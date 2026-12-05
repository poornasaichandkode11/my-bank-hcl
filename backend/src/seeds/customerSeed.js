import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Customer } from "../models/Customer.js";

dotenv.config();

const password = process.env.SEED_CUSTOMER_PASSWORD;
if (!password) throw new Error("SEED_CUSTOMER_PASSWORD is required");
if (process.env.NODE_ENV === "production") throw new Error("Seed is disabled in production");

const customers = [
  { customerId: "C1001", firstName: "John", lastName: "Smith", email: "john.smith@example.com" },
  { customerId: "C1002", firstName: "Priya", lastName: "Patel", email: "priya.patel@example.com" }
];

await connectDatabase(process.env.MONGODB_URI);
for (const customer of customers) {
  const passwordHash = await bcrypt.hash(password, 12);
  await Customer.findOneAndUpdate(
    { customerId: customer.customerId },
    { $set: { ...customer, passwordHash, role: "CUSTOMER", isActive: true } },
    { upsert: true, runValidators: true, new: true }
  );
}
await disconnectDatabase();
console.log("Seeded 2 development customers");
