import mongoose from "mongoose";

const passwordHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const customerSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, trim: true, maxlength: 32 },
    firstName: { type: String, required: true, trim: true, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, maxlength: 50 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email must be valid"]
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: [passwordHashPattern, "Password must be stored as a bcrypt hash"]
    },
    role: { type: String, enum: ["CUSTOMER", "ADMIN"], default: "CUSTOMER" },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

customerSchema.index({ customerId: 1 }, { unique: true });
customerSchema.index({ email: 1 }, { unique: true });

export const Customer = mongoose.models.Customer || mongoose.model("Customer", customerSchema);
