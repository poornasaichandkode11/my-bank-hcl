import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  idempotencyHeaderSchema,
  paginationQuerySchema
} from "../validators/commonValidator.js";
import {
  createTransferSchema,
  transferIdParamsSchema,
  verifyTransferOtpSchema
} from "../validators/transferValidator.js";

const createLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many transfer requests. Please try again later." }
});

const otpLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many verification requests. Please try again later." }
});

const resendLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many code requests. Please try again later." }
});

export function createTransferRoutes(transferController) {
  const router = Router();
  router.use(authMiddleware);
  router.get("/", validate(paginationQuerySchema, "query"), transferController.list);
  router.post(
    "/",
    createLimit,
    validate(idempotencyHeaderSchema, "headers"),
    validate(createTransferSchema),
    transferController.create
  );
  router.get("/:transferRequestId", validate(transferIdParamsSchema, "params"), transferController.get);
  router.post(
    "/:transferRequestId/otp",
    resendLimit,
    validate(transferIdParamsSchema, "params"),
    transferController.resendOtp
  );
  router.post(
    "/:transferRequestId/verify",
    otpLimit,
    validate(transferIdParamsSchema, "params"),
    validate(verifyTransferOtpSchema),
    transferController.verifyOtp
  );
  return router;
}
