import { z } from "zod";

export const loginSchema = z.object({
  customerId: z.string().trim().min(1, "Customer ID is required").max(32),
  password: z.string().min(1, "Password is required").max(128)
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  email: z.string().trim().email("Enter a valid email address").max(254).toLowerCase(),
  password: z.string().min(12, "Password must be at least 12 characters").max(128)
});
