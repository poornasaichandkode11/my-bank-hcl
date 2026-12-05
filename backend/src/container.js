import { logger } from "./config/logger.js";
import { AdminController } from "./controllers/adminController.js";
import { AccountController } from "./controllers/accountController.js";
import { AuthRepository } from "./repositories/authRepository.js";
import { AccountRepository } from "./repositories/accountRepository.js";
import { AdminRepository } from "./repositories/adminRepository.js";
import { BeneficiaryRepository } from "./repositories/beneficiaryRepository.js";
import { TransactionRepository } from "./repositories/transactionRepository.js";
import { TransferRequestRepository } from "./repositories/transferRequestRepository.js";
import { AuditLogRepository } from "./repositories/auditLogRepository.js";
import { AuthService } from "./services/authService.js";
import { AccountService } from "./services/accountService.js";
import { AdminService } from "./services/adminService.js";
import { BeneficiaryService } from "./services/beneficiaryService.js";
import { TransactionService } from "./services/transactionService.js";
import { TransferService } from "./services/transferService.js";
import { EmailService } from "./services/emailService.js";
import { AuthController } from "./controllers/authController.js";
import { BeneficiaryController } from "./controllers/beneficiaryController.js";
import { TransferController } from "./controllers/transferController.js";
import { createAdminMiddleware } from "./middleware/adminMiddleware.js";

export function createContainer() {
  const authRepository = new AuthRepository();
  const accountRepository = new AccountRepository();
  const adminRepository = new AdminRepository();
  const beneficiaryRepository = new BeneficiaryRepository();
  const transactionRepository = new TransactionRepository();
  const transferRequestRepository = new TransferRequestRepository();
  const auditLogRepository = new AuditLogRepository();
  const emailService = new EmailService();
  const authService = new AuthService(authRepository, logger);
  const accountService = new AccountService(authRepository, accountRepository, transactionRepository);
  const beneficiaryService = new BeneficiaryService(authRepository, beneficiaryRepository, accountRepository);
  const transactionService = new TransactionService(authRepository, accountRepository, transactionRepository);
  const transferService = new TransferService(
    authRepository,
    accountRepository,
    beneficiaryRepository,
    transferRequestRepository,
    transactionRepository,
    auditLogRepository,
    emailService,
    logger
  );
  const adminService = new AdminService(adminRepository, accountRepository, beneficiaryRepository, transactionRepository);
  const authController = new AuthController(authService);
  const adminController = new AdminController(adminService);
  const accountController = new AccountController(accountService, transactionService);
  const beneficiaryController = new BeneficiaryController(beneficiaryService);
  const transferController = new TransferController(transferService);
  const adminMiddleware = createAdminMiddleware(authRepository);
  return {
    authController,
    adminController,
    adminMiddleware,
    accountController,
    beneficiaryController,
    transferController,
    logger
  };
}
