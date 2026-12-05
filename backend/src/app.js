import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import crypto from "node:crypto";
import { env } from "./config/env.js";
import { createContainer } from "./container.js";
import { createAccountRoutes } from "./routes/accountRoutes.js";
import { createAdminRoutes } from "./routes/adminRoutes.js";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createBeneficiaryRoutes } from "./routes/beneficiaryRoutes.js";
import { createTransferRoutes } from "./routes/transferRoutes.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { originProtection } from "./middleware/originProtection.js";
import { notFoundMiddleware } from "./middleware/notFoundMiddleware.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";

export function createApp() {
  const app = express();
  const container = createContainer();

  app.use(helmet());
  app.use((req, res, next) => {
    req.id = req.headers["x-correlation-id"] || crypto.randomUUID();
    res.setHeader("x-correlation-id", req.id);
    next();
  });
  app.use(requestLogger);
  app.use(cors({
    origin: env.frontendUrl,
    credentials: true
  }));
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false
  }));
  app.use(express.json({ limit: "32kb" }));
  app.use(cookieParser());
  app.use(originProtection);

  app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, message: "My Bank API is running" });
  });
  app.use("/api/auth", createAuthRoutes(container.authController));
  app.use("/api/accounts", createAccountRoutes(container.accountController));
  app.use("/api/admin", createAdminRoutes(container.adminController, container.adminMiddleware));
  app.use("/api/beneficiaries", createBeneficiaryRoutes(container.beneficiaryController));
  app.use("/api/transfers", createTransferRoutes(container.transferController));

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
