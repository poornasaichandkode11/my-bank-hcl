import { Transaction } from "../models/Transaction.js";

export class TransactionRepository {
  findByReference(transactionReference, session) {
    const query = Transaction.findOne({ transactionReference });
    if (session) query.session(session);
    return query;
  }

  createMany(transactions, session) {
    return Transaction.create(transactions, { session, ordered: true });
  }

  async findForAccount(accountId, { page, limit }) {
    const filter = { accountId };
    const [items, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ transactionDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter)
    ]);

    return { items, total };
  }

  async findForAccounts(accountIds, { page, limit }) {
    const filter = { accountId: { $in: accountIds } };
    const [items, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ transactionDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter)
    ]);

    return { items, total };
  }
}
