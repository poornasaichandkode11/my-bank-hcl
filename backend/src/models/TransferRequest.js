import mongoose from "mongoose";

const isSafeInteger = {
  validator: Number.isSafeInteger,
  message: "{PATH} must be a safe integer in paise"
};

const recipientSnapshotSchema = new mongoose.Schema(
  {
    beneficiaryId: { type: mongoose.Schema.Types.ObjectId, ref: "Beneficiary", immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 100, immutable: true },
    accountNumber: { type: String, required: true, trim: true, maxlength: 32, immutable: true },
    sortCode: { type: String, required: true, trim: true, maxlength: 16, immutable: true }
  },
  { _id: false }
);

const transferRequestSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    sourceAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    beneficiaryId: { type: mongoose.Schema.Types.ObjectId, ref: "Beneficiary", required: true },
    recipientSnapshot: { type: recipientSnapshotSchema, required: true, immutable: true },
    transferType: {
      type: String,
      enum: ["INTERNAL", "EXTERNAL_DEMO"],
      default: "INTERNAL",
      required: true,
      immutable: true
    },
    amountPaise: { type: Number, required: true, min: 1, validate: isSafeInteger },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    reference: { type: String, trim: true, maxlength: 18 },
    status: {
      type: String,
      enum: ["PENDING_OTP", "PROCESSING", "COMPLETED", "FAILED", "EXPIRED"],
      default: "PENDING_OTP",
      required: true
    },
    idempotencyKey: { type: String, required: true, trim: true, maxlength: 128 },
    otpHash: {
      type: String,
      required: true,
      select: false,
      match: [/^[a-f\d]{64}$/i, "OTP must be stored as a SHA-256 digest"]
    },
    otpExpiresAt: { type: Date, required: true },
    otpSentAt: { type: Date, required: true },
    otpVerificationAttempts: { type: Number, default: 0, min: 0, validate: isSafeInteger, required: true },
    otpResendCount: { type: Number, default: 0, min: 0, validate: isSafeInteger, required: true },
    verifiedAt: { type: Date },
    completedAt: { type: Date },
    failureCode: { type: String, trim: true, maxlength: 64 }
  },
  { timestamps: true }
);

transferRequestSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true });
transferRequestSchema.index({ customerId: 1, createdAt: -1 });
transferRequestSchema.index({ status: 1, createdAt: -1 });

export const TransferRequest = mongoose.models.TransferRequest || mongoose.model("TransferRequest", transferRequestSchema);
