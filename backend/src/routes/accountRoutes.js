import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  accountIdParamsSchema,
  idempotencyHeaderSchema,
  paginationQuerySchema
} from "../validators/commonValidator.js";
import { accountAmountSchema, createAccountSchema } from "../validators/accountValidator.js";

export function createAccountRoutes(accountController) {
  const router = Router();

  router.use(authMiddleware);
  router.get("/", accountController.list);
  router.post("/", validate(createAccountSchema), accountController.create);
  router.post(
    "/:accountId/deposits",
    validate(accountIdParamsSchema, "params"),
    validate(idempotencyHeaderSchema, "headers"),
    validate(accountAmountSchema),
    accountController.deposit
  );
  router.post(
    "/:accountId/withdrawals",
    validate(accountIdParamsSchema, "params"),
    validate(idempotencyHeaderSchema, "headers"),
    validate(accountAmountSchema),
    accountController.withdraw
  );
  router.get("/:accountId/transactions", validate(accountIdParamsSchema, "params"), validate(paginationQuerySchema, "query"), accountController.listTransactions);
  router.get("/:accountId", validate(accountIdParamsSchema, "params"), accountController.get);
  return router;
}
