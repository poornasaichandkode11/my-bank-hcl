import crypto from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "../errors/AppError.js";
import { isReplicaSetRequired } from "../errors/mongoTransactionError.js";
import { Account } from "../models/Account.js";

function toAccountResponse(account) {
  return {
    id: account._id.toString(),
    accountNumber: account.accountNumber,
    sortCode: account.sortCode,
    accountType: account.accountType,
    balancePaise: account.balancePaise,
    currency: account.currency,
    status: account.status,
    createdAt: account.createdAt
  };
}

function toTransactionResponse(transaction) {
  return {
    id: transaction._id.toString(),
    transactionReference: transaction.transactionReference,
    transactionDate: transaction.transactionDate,
    type: transaction.type,
    direction: transaction.direction,
    amountPaise: transaction.amountPaise,
    balanceAfterPaise: transaction.balanceAfterPaise,
    currency: transaction.currency,
    description: transaction.description
  };
}

function createTransactionReference(customerId, idempotencyKey) {
  return crypto.createHash("sha256").update(`${customerId}:${idempotencyKey}`).digest("hex");
}

function sameMovement(transaction, { accountId, amountPaise, type, direction }) {
  return String(transaction.accountId) === accountId
    && transaction.amountPaise === amountPaise
    && transaction.type === type
    && transaction.direction === direction;
}

export class AccountService {
  constructor(authRepository, accountRepository, transactionRepository) {
    this.authRepository = authRepository;
    this.accountRepository = accountRepository;
    this.transactionRepository = transactionRepository;
  }

  async listAccounts(customerId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const accounts = await this.accountRepository.findForCustomer(customer._id);
    return accounts.map(toAccountResponse);
  }

  async getAccount(customerId, accountId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const account = await this.accountRepository.findByIdForCustomer(accountId, customer._id);
    if (!account) throw new AppError("Account not found", 404);
    return toAccountResponse(account);
  }

  async openAccount(customerId, { accountType, openingAmountPaise }) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    if (customer.role !== "CUSTOMER") {
      throw new AppError("Only customer users can open bank accounts", 403);
    }
    if (!Number.isSafeInteger(openingAmountPaise) || openingAmountPaise <= 0) {
      throw new AppError("Enter a valid initial deposit in paise", 400);
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const session = await Account.startSession();
      try {
        let account;
        await session.withTransaction(async () => {
          const existing = await this.accountRepository.findByCustomerAndType(
            customer._id,
            accountType,
            session
          );
          if (existing) {
            throw new AppError(`You already have a ${accountType.toLowerCase()} account`, 409);
          }

          account = await this.accountRepository.create({
            customerId: customer._id,
            accountNumber: String(crypto.randomInt(10000000, 100000000)),
            sortCode: "10-20-30",
            accountType,
            balancePaise: openingAmountPaise,
            currency: "INR",
            status: "ACTIVE"
          }, session);
          const now = new Date();
          await this.transactionRepository.createMany([{
            accountId: account._id,
            transactionReference: `OPEN-${account._id}`,
            transactionDate: now,
            type: "OPENING_BALANCE",
            direction: "CREDIT",
            amountPaise: openingAmountPaise,
            balanceAfterPaise: openingAmountPaise,
            currency: "INR",
            description: "Simulated opening deposit"
          }], session);
        });
        return toAccountResponse(account);
      } catch (error) {
        if (isReplicaSetRequired(error)) {
          throw new AppError("Account opening requires MongoDB transaction support (Atlas or a replica set)", 503);
        }
        if (error?.code !== 11000) throw error;
        const existing = await this.accountRepository.findByCustomerAndType(customer._id, accountType);
        if (existing) throw new AppError(`You already have a ${accountType.toLowerCase()} account`, 409);
      } finally {
        await session.endSession();
      }
    }

    throw new AppError("Unable to allocate a unique account number. Please try again.", 503);
  }

  deposit(customerId, accountId, amountPaise, idempotencyKey) {
    return this.changeBalance(customerId, accountId, amountPaise, idempotencyKey, {
      type: "CASH_DEPOSIT",
      direction: "CREDIT",
      description: "Simulated cash deposit"
    });
  }

  withdraw(customerId, accountId, amountPaise, idempotencyKey) {
    return this.changeBalance(customerId, accountId, amountPaise, idempotencyKey, {
      type: "CASH_WITHDRAWAL",
      direction: "DEBIT",
      description: "Cash withdrawal"
    });
  }

  async changeBalance(customerId, accountId, amountPaise, idempotencyKey, movement) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    if (customer.role !== "CUSTOMER") {
      throw new AppError("Only customer users can deposit or withdraw funds", 403);
    }
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new AppError("Enter a valid amount in paise", 400);
    }

    const transactionReference = createTransactionReference(customer._id, idempotencyKey);
    const existing = await this.transactionRepository.findByReference(transactionReference);
    if (existing) {
      return this.getExistingMovement(existing, customer, accountId, amountPaise, movement);
    }

    const session = await Account.startSession();
    const transactionId = new mongoose.Types.ObjectId();
    let outcome;
    let duplicateError;
    try {
      await session.withTransaction(async () => {
        outcome = undefined;
        const priorTransaction = await this.transactionRepository.findByReference(
          transactionReference,
          session
        );
        if (priorTransaction) {
          const account = await this.accountRepository.findByIdForCustomer(accountId, customer._id, session);
          if (!account) throw new AppError("Account not found", 404);
          this.assertSameMovement(priorTransaction, accountId, amountPaise, movement);
          outcome = { account, transaction: priorTransaction };
          return;
        }

        const account = await this.accountRepository.findByIdForCustomer(accountId, customer._id, session);
        if (!account) throw new AppError("Account not found", 404);
        if (account.status !== "ACTIVE") throw new AppError("This account is not active", 409);

        let balanceAfterPaise;
        if (movement.direction === "CREDIT") {
          balanceAfterPaise = account.balancePaise + amountPaise;
          if (!Number.isSafeInteger(balanceAfterPaise)) {
            throw new AppError("This deposit would exceed the account balance limit", 409);
          }
        } else {
          if (account.balancePaise < amountPaise) {
            throw new AppError("Insufficient funds", 409);
          }
          balanceAfterPaise = account.balancePaise - amountPaise;
        }

        const result = movement.direction === "CREDIT"
          ? await this.accountRepository.credit(account._id, amountPaise, account.balancePaise, session)
          : await this.accountRepository.debit(account._id, amountPaise, account.balancePaise, session);
        if (result.modifiedCount !== 1) {
          throw new AppError("The account balance changed. Please retry the request.", 409);
        }

        const now = new Date();
        const [transaction] = await this.transactionRepository.createMany([{
          _id: transactionId,
          accountId: account._id,
          transactionReference,
          transactionDate: now,
          type: movement.type,
          direction: movement.direction,
          amountPaise,
          balanceAfterPaise,
          currency: "INR",
          description: movement.description,
          createdAt: now,
          updatedAt: now
        }], session);

        outcome = {
          account: { ...account, balancePaise: balanceAfterPaise, updatedAt: now },
          transaction
        };
      });
    } catch (error) {
      if (isReplicaSetRequired(error)) {
        throw new AppError("Deposits and withdrawals require MongoDB transaction support (Atlas or a replica set)", 503);
      }
      if (error?.code !== 11000) throw error;
      duplicateError = error;
    } finally {
      await session.endSession();
    }

    if (duplicateError) {
      const concurrentTransaction = await this.transactionRepository.findByReference(transactionReference);
      if (!concurrentTransaction) throw duplicateError;
      return this.getExistingMovement(concurrentTransaction, customer, accountId, amountPaise, movement);
    }
    if (!outcome) throw new AppError("Unable to update the account balance", 500);

    return {
      account: toAccountResponse(outcome.account),
      transaction: toTransactionResponse(outcome.transaction)
    };
  }

  async getExistingMovement(transaction, customer, accountId, amountPaise, movement) {
    this.assertSameMovement(transaction, accountId, amountPaise, movement);
    const account = await this.accountRepository.findByIdForCustomer(accountId, customer._id);
    if (!account) throw new AppError("Account not found", 404);
    return {
      account: toAccountResponse(account),
      transaction: toTransactionResponse(transaction)
    };
  }

  assertSameMovement(transaction, accountId, amountPaise, movement) {
    if (!sameMovement(transaction, { accountId, amountPaise, ...movement })) {
      throw new AppError("This idempotency key was already used for a different account operation", 409);
    }
  }
}
