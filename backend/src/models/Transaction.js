import mongoose from "mongoose";

const isSafeInteger = {
  validator: Number.isSafeInteger,
  message: "{PATH} must be a safe integer in pence"
};

const transactionSchema = new mongoose.Schema(
  {
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    transactionReference: { type: String, required: true, trim: true, maxlength: 64 },
    transactionDate: { type: Date, default: Date.now, required: true },
    type: {
      type: String,
      enum: ["OPENING_BALANCE", "CARD_PAYMENT", "CASH_WITHDRAWAL", "DIRECT_DEBIT", "TRANSFER", "CASH_DEPOSIT", "INTEREST", "OTHER"],
      required: true
    },
    direction: { type: String, enum: ["CREDIT", "DEBIT"], required: true },
    amountPence: { type: Number, required: true, min: 1, validate: isSafeInteger },
    balanceAfterPence: { type: Number, required: true, min: 0, validate: isSafeInteger },
    currency: { type: String, enum: ["GBP"], default: "GBP", required: true },
    description: { type: String, required: true, trim: true, maxlength: 140 }
  },
  { timestamps: true }
);

transactionSchema.index({ transactionReference: 1 }, { unique: true });
transactionSchema.index({ accountId: 1, transactionDate: -1 });

export const Transaction = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);
