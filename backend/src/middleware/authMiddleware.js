import jwt from "jsonwebtoken";
import { AppError } from "../errors/AppError.js";
import { env } from "../config/env.js";

export function authMiddleware(req, res, next) {
  const token = req.cookies?.auth_token;
  if (!token) return next(new AppError("Unauthorized", 401));

  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: env.jwtIssuer,
      audience: env.jwtAudience
    });
    req.user = { customerId: payload.customerId, role: payload.role };
    next();
  } catch (error) {
    next(new AppError("Unauthorized", 401));
  }
}
