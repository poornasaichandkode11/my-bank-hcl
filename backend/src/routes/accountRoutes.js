import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { accountIdParamsSchema, paginationQuerySchema } from "../validators/commonValidator.js";

export function createAccountRoutes(accountController) {
  const router = Router();

  router.use(authMiddleware);
  router.get("/", accountController.list);
  router.get("/:accountId/transactions", validate(accountIdParamsSchema, "params"), validate(paginationQuerySchema, "query"), accountController.listTransactions);
  router.get("/:accountId", validate(accountIdParamsSchema, "params"), accountController.get);
  return router;
}
