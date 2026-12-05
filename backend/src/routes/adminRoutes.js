import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  customerIdParamsSchema,
  adminCustomerListQuerySchema,
  updateCustomerRoleSchema
} from "../validators/adminValidator.js";
import { paginationQuerySchema } from "../validators/commonValidator.js";

export function createAdminRoutes(adminController, adminMiddleware) {
  const router = Router();

  router.use(authMiddleware, adminMiddleware);
  router.get("/customers", validate(adminCustomerListQuerySchema, "query"), adminController.listCustomers);
  router.get("/customers/:customerId/transactions", validate(customerIdParamsSchema, "params"), validate(paginationQuerySchema, "query"), adminController.listCustomerTransactions);
  router.patch(
    "/customers/:customerId/role",
    validate(customerIdParamsSchema, "params"),
    validate(updateCustomerRoleSchema),
    adminController.updateCustomerRole
  );
  router.get("/customers/:customerId", validate(customerIdParamsSchema, "params"), adminController.getCustomer);
  return router;
}
