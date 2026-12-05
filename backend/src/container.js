import { logger } from "./config/logger.js";
import { AuthRepository } from "./repositories/authRepository.js";
import { AuthService } from "./services/authService.js";
import { AuthController } from "./controllers/authController.js";

export function createContainer() {
  const authRepository = new AuthRepository();
  const authService = new AuthService(authRepository, logger);
  const authController = new AuthController(authService);
  return { authController, logger };
}
