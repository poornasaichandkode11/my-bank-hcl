import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Account } from "../models/Account.js";
import { Beneficiary } from "../models/Beneficiary.js";
import { Customer } from "../models/Customer.js";
import { Transaction } from "../models/Transaction.js";

dotenv.config();

const password = process.env.SEED_CUSTOMER_PASSWORD;
if (!password) throw new Error("SEED_CUSTOMER_PASSWORD is required");
if (process.env.NODE_ENV === "production") throw new Error("Seed is disabled in production");

const customers = [
  {
    customerId: "C1001",
    firstName: "John",
    lastName: "Smith",
    email: "john.smith@example.com",
    account: {
      accountNumber: "12345678",
      sortCode: "10-20-30",
      balancePaise: 235150,
      transactions: [
        { transactionReference: "SEED-C1001-001", transactionDate: new Date("2025-11-03T09:00:00Z"), type: "OPENING_BALANCE", direction: "CREDIT", amountPaise: 250000, balanceAfterPaise: 250000, description: "Opening balance" },
        { transactionReference: "SEED-C1001-002", transactionDate: new Date("2025-11-08T14:30:00Z"), type: "CARD_PAYMENT", direction: "DEBIT", amountPaise: 1250, balanceAfterPaise: 248750, description: "Coffee shop" },
        { transactionReference: "SEED-C1001-003", transactionDate: new Date("2025-11-12T08:15:00Z"), type: "DIRECT_DEBIT", direction: "DEBIT", amountPaise: 15000, balanceAfterPaise: 233750, description: "Utility bill" },
        { transactionReference: "SEED-C1001-004", transactionDate: new Date("2025-11-15T11:10:00Z"), type: "CARD_PAYMENT", direction: "CREDIT", amountPaise: 1400, balanceAfterPaise: 235150, description: "Card payment refund" }
      ]
    },
    beneficiary: {
      name: "Priya Patel",
      beneficiaryAccountNumber: "87654321",
      beneficiarySortCode: "40-50-60"
    }
  },
  {
    customerId: "C1002",
    firstName: "Priya",
    lastName: "Patel",
    email: "priya.patel@example.com",
    account: {
      accountNumber: "87654321",
      sortCode: "40-50-60",
      balancePaise: 173250,
      transactions: [
        { transactionReference: "SEED-C1002-001", transactionDate: new Date("2025-11-02T10:00:00Z"), type: "OPENING_BALANCE", direction: "CREDIT", amountPaise: 200000, balanceAfterPaise: 200000, description: "Opening balance" },
        { transactionReference: "SEED-C1002-002", transactionDate: new Date("2025-11-09T16:20:00Z"), type: "CARD_PAYMENT", direction: "DEBIT", amountPaise: 8750, balanceAfterPaise: 191250, description: "Grocery shop" },
        { transactionReference: "SEED-C1002-003", transactionDate: new Date("2025-11-14T07:45:00Z"), type: "DIRECT_DEBIT", direction: "DEBIT", amountPaise: 18000, balanceAfterPaise: 173250, description: "Mobile phone bill" }
      ]
    },
    beneficiary: {
      name: "John Smith",
      beneficiaryAccountNumber: "12345678",
      beneficiarySortCode: "10-20-30"
    }
  }
];

for (const customer of customers) {
  let balancePaise = 0;
  for (const transaction of customer.account.transactions) {
    balancePaise += transaction.direction === "CREDIT" ? transaction.amountPaise : -transaction.amountPaise;
    if (!Number.isSafeInteger(balancePaise) || balancePaise < 0 || balancePaise !== transaction.balanceAfterPaise) {
      throw new Error(`Inconsistent transaction history for ${customer.customerId}`);
    }
  }
  if (balancePaise !== customer.account.balancePaise) {
    throw new Error(`Seed balance does not match transaction history for ${customer.customerId}`);
  }
}

await connectDatabase(process.env.MONGODB_URI);
try {
  for (const customerSeed of customers) {
    const passwordHash = await bcrypt.hash(password, 12);
    const customer = await Customer.findOneAndUpdate(
      { customerId: customerSeed.customerId },
      {
        $setOnInsert: {
          customerId: customerSeed.customerId,
          firstName: customerSeed.firstName,
          lastName: customerSeed.lastName,
          email: customerSeed.email,
          passwordHash,
          role: "CUSTOMER",
          isActive: true
        }
      },
      { upsert: true, runValidators: true, new: true }
    );

    const accountSeed = customerSeed.account;
    const account = await Account.findOneAndUpdate(
      { accountNumber: accountSeed.accountNumber, sortCode: accountSeed.sortCode },
      {
        $setOnInsert: {
          customerId: customer._id,
          accountNumber: accountSeed.accountNumber,
          sortCode: accountSeed.sortCode,
          accountType: "CURRENT",
          balancePaise: accountSeed.balancePaise,
          currency: "INR",
          status: "ACTIVE"
        }
      },
      { upsert: true, runValidators: true, new: true }
    );

    const isSeedAccount = account.customerId.equals(customer._id) && account.balancePaise === accountSeed.balancePaise;
    if (isSeedAccount) {
      for (const transactionSeed of accountSeed.transactions) {
        const transaction = await Transaction.findOneAndUpdate(
          { transactionReference: transactionSeed.transactionReference },
          {
            $setOnInsert: {
              accountId: account._id,
              ...transactionSeed,
              currency: "INR"
            }
          },
          { upsert: true, runValidators: true, new: true }
        );
        const matchesSeed = transaction.accountId.equals(account._id)
          && transaction.transactionDate.getTime() === transactionSeed.transactionDate.getTime()
          && transaction.type === transactionSeed.type
          && transaction.direction === transactionSeed.direction
          && transaction.amountPaise === transactionSeed.amountPaise
          && transaction.balanceAfterPaise === transactionSeed.balanceAfterPaise
          && transaction.currency === "INR"
          && transaction.description === transactionSeed.description;
        if (!matchesSeed) {
          throw new Error(`Seed transaction reference conflict: ${transactionSeed.transactionReference}`);
        }
      }
    } else {
      console.warn(`Skipped seed transaction history for existing account ${accountSeed.accountNumber}`);
    }

    const beneficiary = await Beneficiary.findOneAndUpdate(
      {
        customerId: customer._id,
        beneficiaryAccountNumber: customerSeed.beneficiary.beneficiaryAccountNumber,
        beneficiarySortCode: customerSeed.beneficiary.beneficiarySortCode
      },
      {
        $setOnInsert: {
          customerId: customer._id,
          ...customerSeed.beneficiary,
          currency: "INR",
          isActive: true
        }
      },
      { upsert: true, runValidators: true, new: true }
    );
    if (!beneficiary.customerId.equals(customer._id)) {
      throw new Error(`Seed beneficiary ownership conflict for customer ${customerSeed.customerId}`);
    }
  }

  if (process.env.SEED_ADMIN_PASSWORD) {
    const adminPasswordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
    await Customer.findOneAndUpdate(
      { customerId: "A9001" },
      {
        $setOnInsert: {
          customerId: "A9001",
          firstName: "Bank",
          lastName: "Administrator",
          email: "admin@example.com",
          passwordHash: adminPasswordHash,
          role: "ADMIN",
          isActive: true
        }
      },
      { upsert: true, runValidators: true, new: true }
    );
  }
} finally {
  await disconnectDatabase();
}
console.log("Seeded development customers, accounts, beneficiaries and transaction history");
