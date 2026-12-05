import { AppError } from "../errors/AppError.js";

export function createAdminMiddleware(authRepository) {
  return async (req, res, next) => {
    try {
      const customer = await authRepository.findActiveByCustomerId(req.user.customerId);
      if (!customer || customer.role !== "ADMIN") {
        return next(new AppError("Forbidden", 403));
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
