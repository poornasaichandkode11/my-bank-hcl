import { z } from "zod";

const objectIdSchema = z.string().regex(/^[\da-f]{24}$/i, "Invalid ID");

export const accountIdParamsSchema = z.object({
  accountId: objectIdSchema
});

export const beneficiaryIdParamsSchema = z.object({
  beneficiaryId: objectIdSchema
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const idempotencyHeaderSchema = z.object({
  "idempotency-key": z.string().trim().min(8).max(128).regex(/^[\w.-]+$/, "Invalid idempotency key")
}).passthrough();
