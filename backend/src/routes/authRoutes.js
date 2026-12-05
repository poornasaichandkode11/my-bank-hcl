import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../middleware/validateMiddleware.js";
import { loginSchema, registerSchema } from "../validators/authValidator.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

export function createAuthRoutes(authController) {
  const router = Router();
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many login attempts" }
  });
  const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many registration attempts" }
  });

  router.post("/register", registrationLimiter, validate(registerSchema), authController.register);
  router.post("/login", loginLimiter, validate(loginSchema), authController.login);
  router.post("/logout", authMiddleware, authController.logout);
  router.get("/me", authMiddleware, authController.getCurrentUser);
  return router;
}
