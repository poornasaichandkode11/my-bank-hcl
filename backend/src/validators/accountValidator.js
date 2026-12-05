import { z } from "zod";

export const createAccountSchema = z.object({
  accountType: z.enum(["CURRENT", "SAVINGS"]),
  openingAmountPaise: z.number().int().safe().positive()
}).strict();

export const accountAmountSchema = z.object({
  amountPaise: z.number().int().safe().positive()
}).strict();
