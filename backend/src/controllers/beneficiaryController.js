export class BeneficiaryController {
  constructor(beneficiaryService) {
    this.beneficiaryService = beneficiaryService;
  }

  list = async (req, res, next) => {
    try {
      const beneficiaries = await this.beneficiaryService.list(req.user.customerId);
      res.status(200).json({ success: true, data: beneficiaries });
    } catch (error) {
      next(error);
    }
  };

  availableAccounts = async (req, res, next) => {
    try {
      const accounts = await this.beneficiaryService.listAvailableAccounts(req.user.customerId);
      res.status(200).json({ success: true, data: accounts });
    } catch (error) {
      next(error);
    }
  };

  get = async (req, res, next) => {
    try {
      const beneficiary = await this.beneficiaryService.get(
        req.user.customerId,
        req.validatedParams.beneficiaryId
      );
      res.status(200).json({ success: true, data: beneficiary });
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const beneficiary = await this.beneficiaryService.create(req.user.customerId, req.body);
      res.status(201).json({
        success: true,
        message: "Beneficiary created",
        data: beneficiary
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const beneficiary = await this.beneficiaryService.update(
        req.user.customerId,
        req.validatedParams.beneficiaryId,
        req.body
      );
      res.status(200).json({ success: true, data: beneficiary });
    } catch (error) {
      next(error);
    }
  };

  deactivate = async (req, res, next) => {
    try {
      const beneficiary = await this.beneficiaryService.deactivate(
        req.user.customerId,
        req.validatedParams.beneficiaryId
      );
      res.status(200).json({
        success: true,
        message: "Beneficiary deactivated",
        data: beneficiary
      });
    } catch (error) {
      next(error);
    }
  };
}
