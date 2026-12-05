import { logger } from "./config/logger.js";
import { AdminController } from "./controllers/adminController.js";
import { AccountController } from "./controllers/accountController.js";
import { AuthRepository } from "./repositories/authRepository.js";
import { AccountRepository } from "./repositories/accountRepository.js";
import { AdminRepository } from "./repositories/adminRepository.js";
import { BeneficiaryRepository } from "./repositories/beneficiaryRepository.js";
import { TransactionRepository } from "./repositories/transactionRepository.js";
import { AuthService } from "./services/authService.js";
import { AccountService } from "./services/accountService.js";
import { AdminService } from "./services/adminService.js";
import { BeneficiaryService } from "./services/beneficiaryService.js";
import { TransactionService } from "./services/transactionService.js";
import { AuthController } from "./controllers/authController.js";
import { BeneficiaryController } from "./controllers/beneficiaryController.js";
import { createAdminMiddleware } from "./middleware/adminMiddleware.js";

export function createContainer() {
  const authRepository = new AuthRepository();
  const accountRepository = new AccountRepository();
  const adminRepository = new AdminRepository();
  const beneficiaryRepository = new BeneficiaryRepository();
  const transactionRepository = new TransactionRepository();
  const authService = new AuthService(authRepository, logger);
  const accountService = new AccountService(authRepository, accountRepository);
  const beneficiaryService = new BeneficiaryService(authRepository, beneficiaryRepository);
  const transactionService = new TransactionService(authRepository, accountRepository, transactionRepository);
  const adminService = new AdminService(adminRepository, accountRepository, beneficiaryRepository, transactionRepository);
  const authController = new AuthController(authService);
  const adminController = new AdminController(adminService);
  const accountController = new AccountController(accountService, transactionService);
  const beneficiaryController = new BeneficiaryController(beneficiaryService);
  const adminMiddleware = createAdminMiddleware(authRepository);
  return { authController, adminController, adminMiddleware, accountController, beneficiaryController, logger };
}
