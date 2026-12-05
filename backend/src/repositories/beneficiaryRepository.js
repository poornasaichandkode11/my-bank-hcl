import { Beneficiary } from "../models/Beneficiary.js";

export class BeneficiaryRepository {
  findForCustomer(customerId) {
    return Beneficiary.find({ customerId, isActive: true }).sort({ name: 1 }).lean();
  }

  findAllForCustomer(customerId) {
    return Beneficiary.find({ customerId }).sort({ name: 1 }).lean();
  }

  findByIdForCustomer(beneficiaryId, customerId, session) {
    const query = Beneficiary.findOne({ _id: beneficiaryId, customerId, isActive: true });
    if (session) query.session(session);
    return query.lean();
  }

  create(beneficiary) {
    return Beneficiary.create(beneficiary);
  }

  updateForCustomer(beneficiaryId, customerId, changes) {
    return Beneficiary.findOneAndUpdate(
      { _id: beneficiaryId, customerId, isActive: true },
      { $set: changes },
      { new: true, runValidators: true }
    );
  }

  deactivateForCustomer(beneficiaryId, customerId) {
    return Beneficiary.findOneAndUpdate(
      { _id: beneficiaryId, customerId, isActive: true },
      { $set: { isActive: false } },
      { new: true }
    );
  }
}
