import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";

export function originProtection(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && origin !== env.frontendUrl) {
    return next(new AppError("Request origin not allowed", 403));
  }
  next();
}
