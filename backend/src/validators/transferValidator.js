import { z } from "zod";

const objectIdSchema = z.string().regex(/^[\da-f]{24}$/i, "Invalid ID");

export const transferIdParamsSchema = z.object({
  transferRequestId: objectIdSchema
});

export const createTransferSchema = z.object({
  sourceAccountId: objectIdSchema,
  beneficiaryId: objectIdSchema,
  transferType: z.enum(["INTERNAL", "EXTERNAL_DEMO"]).default("INTERNAL"),
  amountPaise: z.number().int().safe().positive(),
  reference: z.string().trim().max(18).optional()
}).strict();

export const verifyTransferOtpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code")
}).strict();
