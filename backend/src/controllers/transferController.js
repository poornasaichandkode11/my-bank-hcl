export class TransferController {
  constructor(transferService) {
    this.transferService = transferService;
  }

  create = async (req, res, next) => {
    try {
      const transfer = await this.transferService.create(
        req.user.customerId,
        { ...req.body, idempotencyKey: req.validatedHeaders["idempotency-key"] },
        req.id
      );
      res.status(201).json({ success: true, data: transfer });
    } catch (error) {
      next(error);
    }
  };

  list = async (req, res, next) => {
    try {
      const result = await this.transferService.list(req.user.customerId, req.validatedQuery);
      res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
    } catch (error) {
      next(error);
    }
  };

  get = async (req, res, next) => {
    try {
      const transfer = await this.transferService.get(
        req.user.customerId,
        req.validatedParams.transferRequestId
      );
      res.status(200).json({ success: true, data: transfer });
    } catch (error) {
      next(error);
    }
  };

  resendOtp = async (req, res, next) => {
    try {
      const transfer = await this.transferService.resendOtp(
        req.user.customerId,
        req.validatedParams.transferRequestId,
        req.id
      );
      res.status(200).json({ success: true, data: transfer });
    } catch (error) {
      next(error);
    }
  };

  verifyOtp = async (req, res, next) => {
    try {
      const transfer = await this.transferService.verifyOtp(
        req.user.customerId,
        req.validatedParams.transferRequestId,
        req.body.otp,
        req.id
      );
      res.status(200).json({ success: true, data: transfer });
    } catch (error) {
      next(error);
    }
  };
}
