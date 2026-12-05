import { Customer } from "../models/Customer.js";

export class AuthRepository {
  async findByCustomerId(customerId) {
    return Customer.findOne({ customerId }).select("+passwordHash");
  }

  async findByDatabaseId(id) {
    return Customer.findById(id);
  }

  async findByEmail(email) {
    return Customer.findOne({ email });
  }

  async createCustomer(customer) {
    return Customer.create(customer);
  }

  async findSafeByCustomerId(customerId) {
    return Customer.findOne({ customerId });
  }

  async findActiveByCustomerId(customerId) {
    return Customer.findOne({ customerId, isActive: true });
  }
}
