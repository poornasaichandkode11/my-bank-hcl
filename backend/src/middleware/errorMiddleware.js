import mongoose from "mongoose";
import { AppError } from "../errors/AppError.js";
import { logger } from "../config/logger.js";

export function errorMiddleware(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error";

  if (statusCode >= 500) {
    logger.error("API request failed", {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl,
      message: error.message,
      stack: error.stack
    });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Invalid request data";
  } else if (error?.code === 11000) {
    statusCode = 409;
    message = "A record with that value already exists";
  } else if (error instanceof SyntaxError && "body" in error) {
    statusCode = 400;
    message = "Malformed JSON request";
  } else if (!(error instanceof AppError) && statusCode === 500) {
    message = "Internal server error";
  }

  res.status(statusCode).json({ success: false, message });
}
