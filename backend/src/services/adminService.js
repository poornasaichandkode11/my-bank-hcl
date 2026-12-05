import { AppError } from "../errors/AppError.js";

function toCustomerResponse(customer) {
  return {
    id: customer._id.toString(),
    customerId: customer.customerId,
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email,
    role: customer.role,
    isActive: customer.isActive,
    createdAt: customer.createdAt
  };
}

function toAccountResponse(account) {
  return {
    id: account._id.toString(),
    accountNumber: account.accountNumber,
    sortCode: account.sortCode,
    accountType: account.accountType,
    balancePaise: account.balancePaise,
    currency: account.currency,
    status: account.status,
    createdAt: account.createdAt
  };
}

function toBeneficiaryResponse(beneficiary) {
  return {
    id: beneficiary._id.toString(),
    name: beneficiary.name,
    beneficiaryAccountNumber: beneficiary.beneficiaryAccountNumber,
    beneficiarySortCode: beneficiary.beneficiarySortCode,
    currency: beneficiary.currency,
    isActive: beneficiary.isActive,
    createdAt: beneficiary.createdAt
  };
}

function toTransactionResponse(transaction) {
  return {
    id: transaction._id.toString(),
    transactionReference: transaction.transactionReference,
    accountId: transaction.accountId.toString(),
    transactionDate: transaction.transactionDate,
    type: transaction.type,
    direction: transaction.direction,
    amountPaise: transaction.amountPaise,
    balanceAfterPaise: transaction.balanceAfterPaise,
    currency: transaction.currency,
    description: transaction.description
  };
}

function toPagination(page, limit, total) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}

export class AdminService {
  constructor(adminRepository, accountRepository, beneficiaryRepository, transactionRepository) {
    this.adminRepository = adminRepository;
    this.accountRepository = accountRepository;
    this.beneficiaryRepository = beneficiaryRepository;
    this.transactionRepository = transactionRepository;
  }

  async listCustomers(query) {
    const { customers, total } = await this.adminRepository.findCustomers(query);
    return {
      items: customers.map(toCustomerResponse),
      pagination: toPagination(query.page, query.limit, total)
    };
  }

  async getCustomer(customerId) {
    const customer = await this.adminRepository.findCustomerByCustomerId(customerId);
    if (!customer) throw new AppError("Customer not found", 404);

    const [accounts, beneficiaries] = await Promise.all([
      this.accountRepository.findForCustomer(customer._id),
      this.beneficiaryRepository.findAllForCustomer(customer._id)
    ]);

    return {
      customer: toCustomerResponse(customer),
      accounts: accounts.map(toAccountResponse),
      beneficiaries: beneficiaries.map(toBeneficiaryResponse)
    };
  }

  async listCustomerTransactions(customerId, pagination) {
    const customer = await this.adminRepository.findCustomerByCustomerId(customerId);
    if (!customer) throw new AppError("Customer not found", 404);

    const accounts = await this.accountRepository.findForCustomer(customer._id);
    const result = await this.transactionRepository.findForAccounts(
      accounts.map((account) => account._id),
      pagination
    );

    return {
      items: result.items.map(toTransactionResponse),
      pagination: toPagination(pagination.page, pagination.limit, result.total)
    };
  }

  async updateCustomerRole(customerId, role, actorCustomerId) {
    const customer = await this.adminRepository.findCustomerByCustomerId(customerId);
    if (!customer) throw new AppError("Customer not found", 404);
    if (customer.customerId === actorCustomerId && role !== customer.role) {
      throw new AppError("You cannot change your own role", 403);
    }

    if (customer.isActive && customer.role === "ADMIN" && role === "CUSTOMER") {
      const activeAdminCount = await this.adminRepository.countActiveAdmins();
      if (activeAdminCount <= 1) {
        throw new AppError("At least one active admin must remain", 409);
      }
    }

    if (role === customer.role) return toCustomerResponse(customer);

    const updatedCustomer = await this.adminRepository.updateCustomerRole(customerId, role);
    if (!updatedCustomer) throw new AppError("Customer not found", 404);
    return toCustomerResponse(updatedCustomer);
  }
}
