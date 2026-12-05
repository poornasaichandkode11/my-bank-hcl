export class AccountController {
  constructor(accountService, transactionService) {
    this.accountService = accountService;
    this.transactionService = transactionService;
  }

  list = async (req, res, next) => {
    try {
      const accounts = await this.accountService.listAccounts(req.user.customerId);
      res.status(200).json({ success: true, data: accounts });
    } catch (error) {
      next(error);
    }
  };

  get = async (req, res, next) => {
    try {
      const account = await this.accountService.getAccount(
        req.user.customerId,
        req.validatedParams.accountId
      );
      res.status(200).json({ success: true, data: account });
    } catch (error) {
      next(error);
    }
  };

  listTransactions = async (req, res, next) => {
    try {
      const result = await this.transactionService.listForAccount(
        req.user.customerId,
        req.validatedParams.accountId,
        req.validatedQuery
      );
      res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
    } catch (error) {
      next(error);
    }
  };
}
