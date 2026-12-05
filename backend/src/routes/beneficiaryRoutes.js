import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { beneficiaryIdParamsSchema } from "../validators/commonValidator.js";
import { createBeneficiarySchema, updateBeneficiarySchema } from "../validators/beneficiaryValidator.js";

export function createBeneficiaryRoutes(beneficiaryController) {
  const router = Router();

  router.use(authMiddleware);
  router.get("/available-accounts", beneficiaryController.availableAccounts);
  router.get("/", beneficiaryController.list);
  router.get("/:beneficiaryId", validate(beneficiaryIdParamsSchema, "params"), beneficiaryController.get);
  router.post("/", validate(createBeneficiarySchema), beneficiaryController.create);
  router.patch("/:beneficiaryId", validate(beneficiaryIdParamsSchema, "params"), validate(updateBeneficiarySchema), beneficiaryController.update);
  router.delete("/:beneficiaryId", validate(beneficiaryIdParamsSchema, "params"), beneficiaryController.deactivate);
  return router;
}
