import { z } from "zod";
import { paginationQuerySchema } from "./commonValidator.js";

export const customerIdParamsSchema = z.object({
  customerId: z.string().trim().regex(/^[A-Za-z0-9-]{1,32}$/, "Invalid customer ID")
});

export const adminCustomerListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).default("")
});

export const updateCustomerRoleSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN"])
});
