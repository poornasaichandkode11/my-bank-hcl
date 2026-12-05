import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Account } from "../models/Account.js";
import { Beneficiary } from "../models/Beneficiary.js";
import { Transaction } from "../models/Transaction.js";
import { TransferRequest } from "../models/TransferRequest.js";
import { AuditLog } from "../models/AuditLog.js";

if (process.env.INR_RELABEL_CONFIRM !== "YES") {
  throw new Error("Set INR_RELABEL_CONFIRM=YES to relabel existing monetary data as INR without FX conversion");
}

await connectDatabase(env.mongoUri);
try {
  const duplicateAccountTypes = await Account.collection.aggregate([
    {
      $group: {
        _id: { customerId: "$customerId", accountType: "$accountType" },
        count: { $sum: 1 }
      }
    },
    { $match: { count: { $gt: 1 } } },
    { $limit: 5 }
  ]).toArray();

  const results = await Promise.all([
    Account.collection.updateMany(
      {},
      { $rename: { balancePence: "balancePaise" }, $set: { currency: "INR" } }
    ),
    Transaction.collection.updateMany(
      {},
      {
        $rename: {
          amountPence: "amountPaise",
          balanceAfterPence: "balanceAfterPaise"
        },
        $set: { currency: "INR" }
      }
    ),
    TransferRequest.collection.updateMany(
      {},
      { $rename: { amountPence: "amountPaise" }, $set: { currency: "INR" } }
    ),
    Beneficiary.collection.updateMany({}, { $set: { currency: "INR" } }),
    AuditLog.collection.updateMany(
      { "details.currency": "GBP" },
      {
        $rename: {
          "details.amountPence": "details.amountPaise",
          "details.balanceAfterPence": "details.balanceAfterPaise"
        },
        $set: { "details.currency": "INR" }
      }
    )
  ]);

  if (duplicateAccountTypes.length > 0) {
    const duplicates = duplicateAccountTypes
      .map(({ _id, count }) => `${_id.customerId}:${_id.accountType} (${count})`)
      .join(", ");
    console.warn(`Skipped one-account-per-type index because existing duplicates remain: ${duplicates}`);
  } else {
    const accountTypeIndex = (await Account.collection.indexes()).find(
      ({ key }) => key.customerId === 1 && key.accountType === 1 && Object.keys(key).length === 2
    );
    if (accountTypeIndex && !accountTypeIndex.unique) {
      throw new Error("An existing non-unique customer/account-type index must be resolved before migration");
    }
    if (!accountTypeIndex) {
      await Account.collection.createIndex(
        { customerId: 1, accountType: 1 },
        { unique: true, name: "uniq_customer_account_type" }
      );
    }
  }
  console.info("Relabeled existing monetary records as INR without changing numeric values.");
  console.info(`Updated documents: ${results.map((result) => result.modifiedCount).join(", ")}`);
} finally {
  await disconnectDatabase();
}
