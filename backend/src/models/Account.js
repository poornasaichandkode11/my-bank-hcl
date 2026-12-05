import mongoose from "mongoose";

const isSafeInteger = {
  validator: Number.isSafeInteger,
  message: "{PATH} must be a safe integer in paise"
};

const accountSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    accountNumber: { type: String, required: true, trim: true, match: [/^\d{6,10}$/, "Account number must contain 6 to 10 digits"] },
    sortCode: { type: String, required: true, trim: true, match: [/^\d{2}-?\d{2}-?\d{2}$/, "Sort code must contain six digits"] },
    accountType: { type: String, enum: ["CURRENT", "SAVINGS"], default: "CURRENT", required: true },
    balancePaise: { type: Number, default: 0, min: 0, validate: isSafeInteger, required: true },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    status: { type: String, enum: ["ACTIVE", "FROZEN", "CLOSED"], default: "ACTIVE", required: true }
  },
  { timestamps: true }
);

accountSchema.index({ accountNumber: 1, sortCode: 1 }, { unique: true });
accountSchema.index({ customerId: 1, status: 1 });

export const Account = mongoose.models.Account || mongoose.model("Account", accountSchema);
