import { Customer } from "../models/Customer.js";

const customerProjection = "customerId firstName lastName email role isActive createdAt";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export class AdminRepository {
  async findCustomers({ search, page, limit }) {
    const filter = {};
    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { customerId: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex }
      ];
    }

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .select(customerProjection)
        .sort({ customerId: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Customer.countDocuments(filter)
    ]);

    return { customers, total };
  }

  findCustomerByCustomerId(customerId) {
    return Customer.findOne({ customerId }).select(customerProjection).lean();
  }

  updateCustomerRole(customerId, role) {
    return Customer.findOneAndUpdate(
      { customerId },
      { $set: { role } },
      { new: true, runValidators: true }
    ).select(customerProjection).lean();
  }

  countActiveAdmins() {
    return Customer.countDocuments({ role: "ADMIN", isActive: true });
  }
}
