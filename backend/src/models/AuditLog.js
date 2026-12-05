import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    actorCustomerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    actorType: { type: String, enum: ["CUSTOMER", "ADMIN", "SYSTEM"], default: "SYSTEM", required: true },
    action: {
      type: String,
      enum: [
        "CUSTOMER_REGISTERED",
        "ACCOUNT_OPENED",
        "BENEFICIARY_ADDED",
        "TRANSFER_REQUESTED",
        "TRANSFER_STATUS_CHANGED",
        "TRANSFER_COMPLETED",
        "EXTERNAL_TRANSFER_SIMULATED",
        "TRANSFER_FAILED",
        "LOGIN_SUCCEEDED",
        "LOGIN_FAILED",
        "LOGOUT",
        "OTHER"
      ],
      required: true
    },
    targetType: { type: String, enum: ["CUSTOMER", "ACCOUNT", "TRANSACTION", "BENEFICIARY", "TRANSFER_REQUEST", "SYSTEM"], required: true },
    targetModel: { type: String, enum: ["Customer", "Account", "Transaction", "Beneficiary", "TransferRequest"] },
    targetId: { type: mongoose.Schema.Types.ObjectId, refPath: "targetModel" },
    correlationId: { type: String, trim: true, maxlength: 128 },
    details: { type: mongoose.Schema.Types.Mixed, default: () => ({}) }
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actorCustomerId: 1, createdAt: -1 });

export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
