import { AppError } from "../errors/AppError.js";

function toBeneficiaryResponse(beneficiary) {
  return {
    id: beneficiary._id.toString(),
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
  constructor(authRepository, beneficiaryRepository) {
    this.authRepository = authRepository;
    this.beneficiaryRepository = beneficiaryRepository;
  }

  async list(customerId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiaries = await this.beneficiaryRepository.findForCustomer(customer._id);
    return beneficiaries.map(toBeneficiaryResponse);
  }

  async get(customerId, beneficiaryId) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiary = await this.beneficiaryRepository.findByIdForCustomer(
      beneficiaryId,
      customer._id
    );
    if (!beneficiary) throw new AppError("Beneficiary not found", 404);
    return toBeneficiaryResponse(beneficiary);
  }

  async create(customerId, data) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiary = await this.beneficiaryRepository.create({
      ...data,
      customerId: customer._id,
      currency: "GBP"
    });
    return toBeneficiaryResponse(beneficiary);
  }

  async update(customerId, beneficiaryId, changes) {
    const customer = await this.authRepository.findActiveByCustomerId(customerId);
    if (!customer) throw new AppError("Unauthorized", 401);
    const beneficiary = await this.beneficiaryRepository.updateForCustomer(
      beneficiaryId,
      customer._id,
      changes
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
