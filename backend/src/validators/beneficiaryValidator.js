import { z } from "zod";

const accountNumberSchema = z.string().trim().regex(/^\d{6,10}$/, "Account number must contain 6 to 10 digits");
const sortCodeSchema = z.string().trim().regex(/^\d{2}-?\d{2}-?\d{2}$/, "Sort code must contain six digits");

export const createBeneficiarySchema = z.object({
  name: z.string().trim().min(1).max(100),
  beneficiaryAccountNumber: accountNumberSchema,
  beneficiarySortCode: sortCodeSchema
}).strict();

export const updateBeneficiarySchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  beneficiaryAccountNumber: accountNumberSchema.optional(),
  beneficiarySortCode: sortCodeSchema.optional()
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one beneficiary field to update"
});
