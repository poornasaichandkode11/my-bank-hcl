import { z } from "zod";

const accountNumberSchema = z.string().trim().regex(/^\d{6,10}$/, "Account number must contain 6 to 10 digits");
const sortCodeSchema = z.string().trim().regex(/^\d{2}-?\d{2}-?\d{2}$/, "Sort code must contain six digits");
const accountIdSchema = z.string().regex(/^[\da-f]{24}$/i, "Select a valid My Bank account");

const externalBeneficiarySchema = z.object({
  name: z.string().trim().min(1).max(100),
  beneficiaryAccountNumber: accountNumberSchema,
  beneficiarySortCode: sortCodeSchema
}).strict();

export const createBeneficiarySchema = z.union([
  z.object({ accountId: accountIdSchema }).strict(),
  externalBeneficiarySchema
]);

export const updateBeneficiarySchema = z.object({
  accountId: accountIdSchema.optional(),
  name: z.string().trim().min(1).max(100).optional(),
  beneficiaryAccountNumber: accountNumberSchema.optional(),
  beneficiarySortCode: sortCodeSchema.optional()
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one beneficiary field to update"
}).refine((value) => !value.accountId || (
  value.name === undefined
  && value.beneficiaryAccountNumber === undefined
  && value.beneficiarySortCode === undefined
), {
  message: "Select a My Bank account without external account details"
});
