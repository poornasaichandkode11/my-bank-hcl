import { AppError } from "../errors/AppError.js";

function toAccountResponse(account) {
  return {
    id: account._id.toString(),
    accountNumber: account.accountNumber,
    sortCode: account.sortCode,
    accountType: account.accountType,
    balancePence: account.balancePence,
    currency: account.currency,
    status: account.status,
    createdAt: account.createdAt
  };
}

export class AccountService {
  constructor(authRepository, accountRepository) {
    this.authRepository = authRepository;
    this.accountRepository = accountRepository;
  }

  async listAccounts(customerId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const accounts = await this.accountRepository.findForCustomer(customer._id);
    return accounts.map(toAccountResponse);
  }

  async getAccount(customerId, accountId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const account = await this.accountRepository.findByIdForCustomer(accountId, customer._id);
    if (!account) throw new AppError("Account not found", 404);
    return toAccountResponse(account);
  }
}
