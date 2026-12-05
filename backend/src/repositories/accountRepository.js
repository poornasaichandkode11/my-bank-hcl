import { Account } from "../models/Account.js";

export class AccountRepository {
  findForCustomer(customerId) {
    return Account.find({ customerId }).sort({ createdAt: 1 }).lean();
  }

  findByIdForCustomer(accountId, customerId) {
    return Account.findOne({ _id: accountId, customerId }).lean();
  }
}
