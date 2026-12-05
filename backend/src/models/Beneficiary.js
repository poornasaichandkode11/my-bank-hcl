import mongoose from "mongoose";

const beneficiarySchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    beneficiaryAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    beneficiaryAccountNumber: { type: String, required: true, trim: true, match: [/^\d{6,10}$/, "Account number must contain 6 to 10 digits"] },
    beneficiarySortCode: { type: String, required: true, trim: true, match: [/^\d{2}-?\d{2}-?\d{2}$/, "Sort code must contain six digits"] },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    isActive: { type: Boolean, default: true, required: true }
  },
  { timestamps: true }
);

beneficiarySchema.index(
  { customerId: 1, beneficiaryAccountNumber: 1, beneficiarySortCode: 1 },
  { unique: true }
);
beneficiarySchema.index({ customerId: 1, isActive: 1 });

export const Beneficiary = mongoose.models.Beneficiary || mongoose.model("Beneficiary", beneficiarySchema);
