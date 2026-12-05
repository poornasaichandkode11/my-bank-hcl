import { AppError } from "../errors/AppError.js";

function normalizeSortCode(sortCode) {
  const digits = sortCode.replace(/\D/g, "");
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

function toBeneficiaryResponse(beneficiary, resolvedAccountId) {
  return {
    id: beneficiary._id.toString(),
    accountId: beneficiary.beneficiaryAccountId
      ? beneficiary.beneficiaryAccountId.toString()
      : resolvedAccountId || null,
    name: beneficiary.name,
    beneficiaryAccountNumber: beneficiary.beneficiaryAccountNumber,
    beneficiarySortCode: beneficiary.beneficiarySortCode,
    currency: beneficiary.currency,
    isActive: beneficiary.isActive,
    createdAt: beneficiary.createdAt,
    updatedAt: beneficiary.updatedAt
  };
}

export class BeneficiaryService {
  constructor(authRepository, beneficiaryRepository, accountRepository) {
    this.authRepository = authRepository;
    this.beneficiaryRepository = beneficiaryRepository;
    this.accountRepository = accountRepository;
  }

  async listAvailableAccounts(customerId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer || customer.role !== "CUSTOMER") throw new AppError("Unauthorized", 401);
    const accounts = await this.accountRepository.findAvailableRecipients(customer._id);
    return accounts
      .filter((account) => account.customerId)
      .map((account) => ({
        id: account._id.toString(),
        name: `${account.customerId.firstName} ${account.customerId.lastName}`.trim(),
        accountType: account.accountType,
        maskedAccountNumber: `•••• ${account.accountNumber.slice(-4)}`
      }));
  }

  async list(customerId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiaries = await this.beneficiaryRepository.findForCustomer(customer._id);
    return Promise.all(beneficiaries.map(async (beneficiary) => {
      if (beneficiary.beneficiaryAccountId) return toBeneficiaryResponse(beneficiary);
      const account = await this.accountRepository.findActiveByDetails(
        beneficiary.beneficiaryAccountNumber,
        beneficiary.beneficiarySortCode
      );
      const resolvedAccountId = account && String(account.customerId) !== String(customer._id)
        ? String(account._id)
        : null;
      return toBeneficiaryResponse(beneficiary, resolvedAccountId);
    }));
  }

  async get(customerId, beneficiaryId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiary = await this.beneficiaryRepository.findByIdForCustomer(
      beneficiaryId,
      customer._id
    );
    if (!beneficiary) throw new AppError("Beneficiary not found", 404);
    if (beneficiary.beneficiaryAccountId) return toBeneficiaryResponse(beneficiary);
    const account = await this.accountRepository.findActiveByDetails(
      beneficiary.beneficiaryAccountNumber,
      beneficiary.beneficiarySortCode
    );
    const resolvedAccountId = account && String(account.customerId) !== String(customer._id)
      ? String(account._id)
      : null;
    return toBeneficiaryResponse(beneficiary, resolvedAccountId);
  }

  async create(customerId, data) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    let beneficiaryData;
    if (data.accountId) {
      const account = await this.accountRepository.findActiveRecipientById(data.accountId, customer._id);
      if (!account) throw new AppError("Choose an active account belonging to another My Bank customer", 400);
      beneficiaryData = {
        beneficiaryAccountId: account._id,
        name: `${account.customerId.firstName} ${account.customerId.lastName}`.trim(),
        beneficiaryAccountNumber: account.accountNumber,
        beneficiarySortCode: normalizeSortCode(account.sortCode)
      };
    } else {
      beneficiaryData = {
        name: data.name,
        beneficiaryAccountNumber: data.beneficiaryAccountNumber,
        beneficiarySortCode: normalizeSortCode(data.beneficiarySortCode)
      };
    }
    const beneficiary = await this.beneficiaryRepository.create({
      ...beneficiaryData,
      customerId: customer._id,
      currency: "INR"
    });
    return toBeneficiaryResponse(beneficiary);
  }

  async update(customerId, beneficiaryId, changes) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    let beneficiaryChanges = changes;
    if (changes.accountId) {
      const account = await this.accountRepository.findActiveRecipientById(changes.accountId, customer._id);
      if (!account) throw new AppError("Choose an active account belonging to another My Bank customer", 400);
      beneficiaryChanges = {
        beneficiaryAccountId: account._id,
        name: `${account.customerId.firstName} ${account.customerId.lastName}`.trim(),
        beneficiaryAccountNumber: account.accountNumber,
        beneficiarySortCode: normalizeSortCode(account.sortCode)
      };
    } else if (changes.beneficiaryAccountNumber || changes.beneficiarySortCode) {
      beneficiaryChanges = {
        ...changes,
        beneficiaryAccountId: null,
        ...(changes.beneficiarySortCode
          ? { beneficiarySortCode: normalizeSortCode(changes.beneficiarySortCode) }
          : {})
      };
    }
    const beneficiary = await this.beneficiaryRepository.updateForCustomer(
      beneficiaryId,
      customer._id,
      beneficiaryChanges
    );
    if (!beneficiary) throw new AppError("Beneficiary not found", 404);
    return toBeneficiaryResponse(beneficiary);
  }

  async deactivate(customerId, beneficiaryId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiary = await this.beneficiaryRepository.deactivateForCustomer(
      beneficiaryId,
      customer._id
    );
    if (!beneficiary) throw new AppError("Beneficiary not found", 404);
    return toBeneficiaryResponse(beneficiary);
  }
}
