import crypto from "node:crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import { isReplicaSetRequired } from "../errors/mongoTransactionError.js";
import { TransferRequest } from "../models/TransferRequest.js";

const OTP_LIFETIME_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_RESENDS = 3;

function hashOtp(transferRequestId, otp) {
  const secret = env.transferOtpSecret || env.jwtSecret;
  return crypto.createHmac("sha256", secret).update(`${transferRequestId}:${otp}`).digest("hex");
}

function createOtp() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, "0");
}

function matchesOtp(storedHash, transferRequestId, otp) {
  if (!storedHash || !/^\d{6}$/.test(otp)) return false;
  const expected = Buffer.from(storedHash, "hex");
  const actual = Buffer.from(hashOtp(transferRequestId, otp), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function maskEmail(email) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(name.length - 1, 5)))}@${domain}`;
}

function maskAccountNumber(accountNumber) {
  return `•••• ${accountNumber.slice(-4)}`;
}

function toResponse(transfer) {
  const item = typeof transfer.toObject === "function" ? transfer.toObject() : transfer;
  return {
    id: String(item._id),
    sourceAccountId: String(item.sourceAccountId),
    beneficiaryId: item.beneficiaryId ? String(item.beneficiaryId) : null,
    recipient: {
      name: item.recipientSnapshot.name,
      accountNumber: maskAccountNumber(item.recipientSnapshot.accountNumber),
      sortCode: item.recipientSnapshot.sortCode
    },
    transferType: item.transferType || "INTERNAL",
    simulated: (item.transferType || "INTERNAL") === "EXTERNAL_DEMO",
    amountPaise: item.amountPaise,
    currency: item.currency,
    reference: item.reference || "",
    status: item.status,
    otpExpiresAt: item.otpExpiresAt,
    otpSentAt: item.otpSentAt,
    otpResendCount: item.otpResendCount,
    createdAt: item.createdAt,
    completedAt: item.completedAt || null,
    failureCode: item.failureCode || null,
    mockEmail: env.emailDeliveryMode === "mock" && env.nodeEnv !== "production"
  };
}

function sameRequest(transfer, { sourceAccountId, beneficiaryId, transferType = "INTERNAL", amountPaise, reference }) {
  return String(transfer.sourceAccountId) === sourceAccountId
    && String(transfer.beneficiaryId) === beneficiaryId
    && (transfer.transferType || "INTERNAL") === transferType
    && transfer.amountPaise === amountPaise
    && (transfer.reference || "") === (reference || "");
}

export class TransferService {
  constructor(
    authRepository,
    accountRepository,
    beneficiaryRepository,
    transferRequestRepository,
    transactionRepository,
    auditLogRepository,
    emailService,
    logger
  ) {
    this.authRepository = authRepository;
    this.accountRepository = accountRepository;
    this.beneficiaryRepository = beneficiaryRepository;
    this.transferRequestRepository = transferRequestRepository;
    this.transactionRepository = transactionRepository;
    this.auditLogRepository = auditLogRepository;
    this.emailService = emailService;
    this.logger = logger;
  }

  async create(customerId, data, correlationId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);

    const existing = await this.transferRequestRepository.findByIdempotencyKey(
      customer._id,
      data.idempotencyKey
    );
    if (existing) return this.returnExisting(customer, existing, data);

    const sourceAccount = await this.accountRepository.findByIdForCustomer(data.sourceAccountId, customer._id);
    if (!sourceAccount || sourceAccount.status !== "ACTIVE") {
      throw new AppError("An active source account is required", 400);
    }

    const beneficiary = await this.beneficiaryRepository.findByIdForCustomer(data.beneficiaryId, customer._id);
    if (!beneficiary) throw new AppError("Active beneficiary not found", 404);
    const destinationAccount = await this.accountRepository.findActiveByDetails(
      beneficiary.beneficiaryAccountNumber,
      beneficiary.beneficiarySortCode
    );
    const transferType = data.transferType || "INTERNAL";
    if (transferType === "INTERNAL" && !destinationAccount) {
      throw new AppError(
        "No active My Bank account matches this beneficiary. If it is with another bank, choose External bank (demo simulation only).",
        400
      );
    }
    if (transferType === "EXTERNAL_DEMO" && destinationAccount) {
      throw new AppError("This beneficiary matches an active My Bank account. Choose an internal transfer instead.", 400);
    }
    if (transferType === "INTERNAL" && String(sourceAccount._id) === String(destinationAccount._id)) {
      throw new AppError("Choose a different destination account", 400);
    }
    if (sourceAccount.balancePaise < data.amountPaise) {
      throw new AppError("Insufficient funds", 400);
    }

    const now = new Date();
    const otp = createOtp();
    const transferRequestId = new mongoose.Types.ObjectId();
    let transfer;
    try {
      transfer = await this.transferRequestRepository.create({
        _id: transferRequestId,
        customerId: customer._id,
        sourceAccountId: sourceAccount._id,
        beneficiaryId: beneficiary._id,
        recipientSnapshot: {
          beneficiaryId: beneficiary._id,
          name: beneficiary.name,
          accountNumber: beneficiary.beneficiaryAccountNumber,
          sortCode: beneficiary.beneficiarySortCode
        },
        transferType,
        amountPaise: data.amountPaise,
        currency: "INR",
        reference: data.reference,
        status: "PENDING_OTP",
        idempotencyKey: data.idempotencyKey,
        otpHash: hashOtp(String(transferRequestId), otp),
        otpExpiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
        otpSentAt: now,
        otpVerificationAttempts: 0,
        otpResendCount: 0
      });
    } catch (error) {
      if (error?.code !== 11000) throw error;
      const concurrentRequest = await this.transferRequestRepository.findByIdempotencyKey(
        customer._id,
        data.idempotencyKey
      );
      if (!concurrentRequest) throw error;
      return this.returnExisting(customer, concurrentRequest, data);
    }

    let delivery;
    try {
      delivery = await this.emailService.sendTransferOtp({
        to: customer.email,
        customerName: customer.firstName,
        amountPaise: data.amountPaise,
        recipientName: transfer.recipientSnapshot.name,
        recipientAccountNumber: transfer.recipientSnapshot.accountNumber,
        simulatedExternal: transfer.transferType === "EXTERNAL_DEMO",
        otp
      });
    } catch (error) {
      await this.transferRequestRepository.failOtpDelivery(transfer._id, customer._id);
      await this.auditFailure(customer._id, transfer, correlationId, "OTP_DELIVERY_FAILED");
      this.logger.error("Transfer OTP delivery failed", { transferRequestId: String(transfer._id) });
      if (error instanceof AppError) throw error;
      throw new AppError("Could not send the verification email. Please try again later.", 503);
    }

    await this.auditLogRepository.create({
      actorCustomerId: customer._id,
      actorType: "CUSTOMER",
      action: "TRANSFER_REQUESTED",
      targetType: "TRANSFER_REQUEST",
      targetModel: "TransferRequest",
      targetId: transfer._id,
      correlationId,
      details: { amountPaise: data.amountPaise, currency: "INR", transferType }
    });
    return {
      ...toResponse(transfer),
      otpSentTo: maskEmail(customer.email),
      ...(delivery.mode === "mock" ? { mockOtp: otp } : {}),
      message: delivery.mode === "mock"
        ? "Development mock email ready. Enter the code shown below."
        : "A verification code was sent to your registered email address."
    };
  }

  async returnExisting(customer, existing, data) {
    if (!sameRequest(existing, data)) {
      throw new AppError("This idempotency key was already used for a different transfer", 409);
    }
    await this.transferRequestRepository.expireIfNeeded(existing._id, customer._id, new Date());
    const current = await this.transferRequestRepository.findByIdForCustomer(existing._id, customer._id);
    if (!current) throw new AppError("Transfer request not found", 404);
    if (current.status === "FAILED" || current.status === "EXPIRED") {
      throw new AppError("This transfer request can no longer be used. Start a new transfer.", 409);
    }
    return {
      ...toResponse(current),
      otpSentTo: current.status === "PENDING_OTP" ? maskEmail(customer.email) : undefined,
      message: current.status === "PENDING_OTP"
        ? env.emailDeliveryMode === "mock"
          ? "Development mock email is enabled. Resend the code to display a fresh one."
          : "A verification code has already been sent to your registered email address."
        : undefined
    };
  }

  async list(customerId, { page, limit }) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    await this.transferRequestRepository.expireCustomerRequests(customer._id, new Date());
    const { items, total } = await this.transferRequestRepository.findForCustomer(customer._id, { page, limit });
    return {
      items: items.map(toResponse),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    };
  }

  async get(customerId, transferRequestId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    let transfer = await this.transferRequestRepository.findByIdForCustomer(transferRequestId, customer._id);
    if (!transfer) throw new AppError("Transfer request not found", 404);
    await this.transferRequestRepository.expireIfNeeded(transfer._id, customer._id, new Date());
    transfer = await this.transferRequestRepository.findByIdForCustomer(transfer._id, customer._id);
    return toResponse(transfer);
  }

  async resendOtp(customerId, transferRequestId, correlationId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    let transfer = await this.transferRequestRepository.findByIdForCustomer(transferRequestId, customer._id);
    if (!transfer) throw new AppError("Transfer request not found", 404);
    const now = new Date();
    await this.transferRequestRepository.expireIfNeeded(transfer._id, customer._id, now);
    transfer = await this.transferRequestRepository.findByIdForCustomer(transfer._id, customer._id);
    if (transfer.status !== "PENDING_OTP") throw new AppError("This transfer is no longer awaiting verification", 409);
    if (transfer.otpResendCount >= OTP_MAX_RESENDS) {
      throw new AppError("The maximum number of verification-code resends has been reached", 429);
    }

    const otp = createOtp();
    const updated = await this.transferRequestRepository.replaceOtpIfAllowed(transfer, {
      otpHash: hashOtp(String(transfer._id), otp),
      otpExpiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
      otpSentAt: now,
      cooldownCutoff: new Date(now.getTime() - OTP_RESEND_COOLDOWN_MS),
      maxResends: OTP_MAX_RESENDS
    });
    if (!updated) {
      const current = await this.transferRequestRepository.findByIdForCustomer(transfer._id, customer._id);
      if (current.otpResendCount >= OTP_MAX_RESENDS) {
        throw new AppError("The maximum number of verification-code resends has been reached", 429);
      }
      throw new AppError("Please wait before requesting another verification code", 429);
    }

    let delivery;
    try {
      delivery = await this.emailService.sendTransferOtp({
        to: customer.email,
        customerName: customer.firstName,
        amountPaise: updated.amountPaise,
        recipientName: updated.recipientSnapshot.name,
        recipientAccountNumber: updated.recipientSnapshot.accountNumber,
        simulatedExternal: updated.transferType === "EXTERNAL_DEMO",
        otp
      });
    } catch (error) {
      await this.transferRequestRepository.failOtpDelivery(updated._id, customer._id);
      await this.auditFailure(customer._id, updated, correlationId, "OTP_DELIVERY_FAILED");
      this.logger.error("Transfer OTP resend delivery failed", { transferRequestId: String(updated._id) });
      if (error instanceof AppError) throw error;
      throw new AppError("Could not send the verification email. Please try again later.", 503);
    }
    return {
      ...toResponse(updated),
      otpSentTo: maskEmail(customer.email),
      ...(delivery.mode === "mock" ? { mockOtp: otp } : {}),
      message: delivery.mode === "mock"
        ? "Development mock email ready. Enter the new code shown below."
        : "A new verification code was sent to your registered email address."
    };
  }

  async verifyOtp(customerId, transferRequestId, otp, correlationId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    let transfer = await this.transferRequestRepository.findByIdForCustomer(
      transferRequestId,
      customer._id,
      { includeOtp: true }
    );
    if (!transfer) throw new AppError("Transfer request not found", 404);
    if (transfer.status === "COMPLETED") return toResponse(transfer);
    const now = new Date();
    await this.transferRequestRepository.expireIfNeeded(transfer._id, customer._id, now);
    transfer = await this.transferRequestRepository.findByIdForCustomer(
      transfer._id,
      customer._id,
      { includeOtp: true }
    );
    if (transfer.status !== "PENDING_OTP") {
      throw new AppError("This transfer is no longer awaiting verification", 409);
    }
    if (transfer.otpVerificationAttempts >= OTP_MAX_ATTEMPTS) {
      throw new AppError("The maximum number of verification attempts has been reached", 429);
    }
    if (!matchesOtp(transfer.otpHash, transfer._id, otp)) {
      const updated = await this.transferRequestRepository.recordFailedAttempt(transfer, OTP_MAX_ATTEMPTS, now);
      if (!updated) throw new AppError("The transfer request changed. Please refresh and try again.", 409);
      if (updated.status === "FAILED") {
        await this.auditFailure(customer._id, updated, correlationId, "OTP_ATTEMPTS_EXCEEDED");
        throw new AppError("The maximum number of verification attempts has been reached", 429);
      }
      throw new AppError("Invalid verification code", 400);
    }

    const session = await TransferRequest.startSession();
    let outcome;
    try {
      await session.withTransaction(async () => {
        const current = await this.transferRequestRepository.findByIdForCustomer(
          transfer._id,
          customer._id,
          { includeOtp: true, session }
        );
        if (!current || current.status !== "PENDING_OTP" || current.otpExpiresAt <= new Date()) {
          outcome = { conflict: true };
          return;
        }
        if (current.otpVerificationAttempts >= OTP_MAX_ATTEMPTS) {
          outcome = { conflict: true };
          return;
        }
        if (!matchesOtp(current.otpHash, current._id, otp)) {
          outcome = { conflict: true };
          return;
        }
        const processing = await this.transferRequestRepository.markProcessing(current, session, new Date());
        if (!processing) {
          outcome = { conflict: true };
          return;
        }

        const source = await this.accountRepository.findByIdForCustomer(
          processing.sourceAccountId,
          customer._id,
          session
        );
        const beneficiary = await this.beneficiaryRepository.findByIdForCustomer(
          processing.beneficiaryId,
          customer._id,
          session
        );
        const destination = beneficiary
          && processing.transferType !== "EXTERNAL_DEMO"
          ? await this.accountRepository.findActiveByDetails(
            processing.recipientSnapshot.accountNumber,
            processing.recipientSnapshot.sortCode,
            session
          )
          : null;

        let failureCode;
        let failureMessage;
        if (!source || source.status !== "ACTIVE") {
          failureCode = "SOURCE_ACCOUNT_UNAVAILABLE";
          failureMessage = "The source account is no longer available";
        } else if (
          !beneficiary
          || (processing.transferType !== "EXTERNAL_DEMO"
            && (!destination || String(source._id) === String(destination._id)))
        ) {
          failureCode = "BENEFICIARY_ACCOUNT_UNAVAILABLE";
          failureMessage = "The beneficiary account is no longer available";
        } else if (source.balancePaise < processing.amountPaise) {
          failureCode = "INSUFFICIENT_FUNDS";
          failureMessage = "Insufficient funds";
        } else if (
          processing.transferType !== "EXTERNAL_DEMO"
          && !Number.isSafeInteger(destination.balancePaise + processing.amountPaise)
        ) {
          failureCode = "DESTINATION_BALANCE_LIMIT";
          failureMessage = "The destination account cannot accept this transfer";
        }

        if (failureCode) {
          const failed = await this.transferRequestRepository.updateStatus(
            processing._id,
            customer._id,
            "FAILED",
            { failureCode },
            session
          );
          await this.auditLogRepository.create({
            actorCustomerId: customer._id,
            actorType: "CUSTOMER",
            action: "TRANSFER_FAILED",
            targetType: "TRANSFER_REQUEST",
            targetModel: "TransferRequest",
            targetId: processing._id,
            correlationId,
            details: { failureCode, transferType: processing.transferType }
          }, session);
          outcome = { failed: toResponse(failed), failureMessage };
          return;
        }

        const sourceBalanceAfter = source.balancePaise - processing.amountPaise;
        const debit = await this.accountRepository.debit(
          source._id,
          processing.amountPaise,
          source.balancePaise,
          session
        );
        const credit = destination
          ? await this.accountRepository.credit(
            destination._id,
            processing.amountPaise,
            destination.balancePaise,
            session
          )
          : null;
        if (debit.modifiedCount !== 1 || (destination && credit.modifiedCount !== 1)) {
          throw new AppError("Account balances changed. Please retry the transfer.", 409);
        }

        const transferId = String(processing._id);
        const note = processing.reference ? ` - ${processing.reference}` : "";
        const transactions = [{
          accountId: source._id,
          transactionReference: `${transferId}-DEBIT`,
          transactionDate: now,
          type: "TRANSFER",
          direction: "DEBIT",
          amountPaise: processing.amountPaise,
          balanceAfterPaise: sourceBalanceAfter,
          currency: "INR",
          description: `${processing.transferType === "EXTERNAL_DEMO" ? "Demo external transfer to" : "Transfer to"} ${processing.recipientSnapshot.name}${note}`.slice(0, 140)
        }];
        if (destination) {
          transactions.push({
            accountId: destination._id,
            transactionReference: `${transferId}-CREDIT`,
            transactionDate: now,
            type: "TRANSFER",
            direction: "CREDIT",
            amountPaise: processing.amountPaise,
            balanceAfterPaise: destination.balancePaise + processing.amountPaise,
            currency: "INR",
            description: `Transfer from ${customer.firstName}${note}`.slice(0, 140)
          });
        }
        await this.transactionRepository.createMany(transactions, session);
        const completed = await this.transferRequestRepository.updateStatus(
          processing._id,
          customer._id,
          "COMPLETED",
          { completedAt: now },
          session
        );
        await this.auditLogRepository.create({
          actorCustomerId: customer._id,
          actorType: "CUSTOMER",
          action: processing.transferType === "EXTERNAL_DEMO" ? "EXTERNAL_TRANSFER_SIMULATED" : "TRANSFER_COMPLETED",
          targetType: "TRANSFER_REQUEST",
          targetModel: "TransferRequest",
          targetId: processing._id,
          correlationId,
          details: {
            amountPaise: processing.amountPaise,
            currency: "INR",
            sourceAccountId: source._id,
            ...(destination ? { destinationAccountId: destination._id } : {}),
            simulated: processing.transferType === "EXTERNAL_DEMO"
          }
        }, session);
        outcome = { completed: toResponse(completed) };
      });
    } catch (error) {
      if (isReplicaSetRequired(error)) {
        throw new AppError("Fund transfers require MongoDB transaction support (Atlas or a replica set)", 503);
      }
      throw error;
    } finally {
      await session.endSession();
    }

    if (outcome?.conflict) throw new AppError("This transfer can no longer be verified", 409);
    if (outcome?.failed) {
      throw new AppError(outcome.failureMessage, 409);
    }
    if (!outcome?.completed) throw new AppError("Transfer could not be completed", 500);
    return outcome.completed;
  }

  async auditFailure(customerId, transfer, correlationId, failureCode) {
    await this.auditLogRepository.create({
      actorCustomerId: customerId,
      actorType: "CUSTOMER",
      action: "TRANSFER_FAILED",
      targetType: "TRANSFER_REQUEST",
      targetModel: "TransferRequest",
      targetId: transfer._id,
      correlationId,
      details: { failureCode }
    });
  }
}
