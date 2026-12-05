import { Account } from "../models/Account.js";

export class AccountRepository {
  findForCustomer(customerId) {
    return Account.find({ customerId }).sort({ createdAt: 1 }).lean();
  }

  findAvailableRecipients(customerId) {
    return Account.find({ customerId: { $ne: customerId }, status: "ACTIVE" })
      .select("_id customerId accountNumber accountType")
      .populate({
        path: "customerId",
        select: "firstName lastName role isActive",
        match: { role: "CUSTOMER", isActive: true }
      })
      .sort({ createdAt: 1 })
      .lean();
  }

  findActiveRecipientById(accountId, excludedCustomerId) {
    return Account.findOne({
      _id: accountId,
      customerId: { $ne: excludedCustomerId },
      status: "ACTIVE"
    })
      .select("_id customerId accountNumber sortCode accountType")
      .populate({
        path: "customerId",
        select: "firstName lastName role isActive",
        match: { role: "CUSTOMER", isActive: true }
      })
      .lean()
      .then((account) => account?.customerId ? account : null);
  }

  create(account, session) {
    if (session) {
      return Account.create([account], { session, ordered: true }).then(([created]) => created);
    }
    return Account.create(account);
  }

  findByCustomerAndType(customerId, accountType, session) {
    const query = Account.findOne({ customerId, accountType });
    if (session) query.session(session);
    return query.lean();
  }

  findByIdForCustomer(accountId, customerId, session) {
    const query = Account.findOne({ _id: accountId, customerId });
    if (session) query.session(session);
    return query.lean();
  }

  async findActiveByDetails(accountNumber, sortCode, session) {
    const normalizeSortCode = (value) => value.replace(/\D/g, "");
    const query = Account.find({ accountNumber, status: "ACTIVE" });
    if (session) query.session(session);
    const candidates = await query.lean();
    return candidates.find((account) => normalizeSortCode(account.sortCode) === normalizeSortCode(sortCode)) || null;
  }

  debit(accountId, amountPaise, expectedBalancePaise, session) {
    return Account.updateOne(
      {
        _id: accountId,
        status: "ACTIVE",
        balancePaise: { $gte: amountPaise, $eq: expectedBalancePaise }
      },
      { $inc: { balancePaise: -amountPaise } },
      { session }
    );
  }

  credit(accountId, amountPaise, expectedBalancePaise, session) {
    return Account.updateOne(
      { _id: accountId, status: "ACTIVE", balancePaise: expectedBalancePaise },
      { $inc: { balancePaise: amountPaise } },
      { session }
    );
  }
}
