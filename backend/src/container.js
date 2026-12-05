import { logger } from "./config/logger.js";
import { AccountController } from "./controllers/accountController.js";
import { AuthRepository } from "./repositories/authRepository.js";
import { AccountRepository } from "./repositories/accountRepository.js";
import { BeneficiaryRepository } from "./repositories/beneficiaryRepository.js";
import { TransactionRepository } from "./repositories/transactionRepository.js";
import { AuthService } from "./services/authService.js";
import { AccountService } from "./services/accountService.js";
import { BeneficiaryService } from "./services/beneficiaryService.js";
import { TransactionService } from "./services/transactionService.js";
import { AuthController } from "./controllers/authController.js";
import { BeneficiaryController } from "./controllers/beneficiaryController.js";

export function createContainer() {
  const authRepository = new AuthRepository();
  const accountRepository = new AccountRepository();
  const beneficiaryRepository = new BeneficiaryRepository();
  const transactionRepository = new TransactionRepository();
  const authService = new AuthService(authRepository, logger);
  const accountService = new AccountService(authRepository, accountRepository);
  const beneficiaryService = new BeneficiaryService(authRepository, beneficiaryRepository);
  const transactionService = new TransactionService(authRepository, accountRepository, transactionRepository);
  const authController = new AuthController(authService);
  const accountController = new AccountController(accountService, transactionService);
  const beneficiaryController = new BeneficiaryController(beneficiaryService);
  return { authController, accountController, beneficiaryController, logger };
}
