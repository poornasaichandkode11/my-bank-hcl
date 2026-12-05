import { AppError } from "../errors/AppError.js";

function toTransactionResponse(transaction) {
  return {
    id: transaction._id.toString(),
    transactionReference: transaction.transactionReference,
    transactionDate: transaction.transactionDate,
    type: transaction.type,
    direction: transaction.direction,
    amountPence: transaction.amountPence,
    balanceAfterPence: transaction.balanceAfterPence,
    currency: transaction.currency,
    description: transaction.description
  };
}

export class TransactionService {
  constructor(authRepository, accountRepository, transactionRepository) {
    this.authRepository = authRepository;
    this.accountRepository = accountRepository;
    this.transactionRepository = transactionRepository;
  }

  async listForAccount(customerId, accountId, pagination) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);

    const account = await this.accountRepository.findByIdForCustomer(accountId, customer._id);
    if (!account) throw new AppError("Account not found", 404);

    const result = await this.transactionRepository.findForAccount(account._id, pagination);
    return {
      items: result.items.map(toTransactionResponse),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
        pages: Math.ceil(result.total / pagination.limit)
      }
    };
  }
}
