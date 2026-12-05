export class AdminController {
  constructor(adminService) {
    this.adminService = adminService;
  }

  listCustomers = async (req, res, next) => {
    try {
      const result = await this.adminService.listCustomers(req.validatedQuery);
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  };

  getCustomer = async (req, res, next) => {
    try {
      const result = await this.adminService.getCustomer(req.validatedParams.customerId);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  listCustomerTransactions = async (req, res, next) => {
    try {
      const result = await this.adminService.listCustomerTransactions(
        req.validatedParams.customerId,
        req.validatedQuery
      );
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  };

  updateCustomerRole = async (req, res, next) => {
    try {
      const customer = await this.adminService.updateCustomerRole(
        req.validatedParams.customerId,
        req.body.role,
        req.user.customerId
      );
      res.status(200).json({ success: true, data: customer });
    } catch (error) {
      next(error);
    }
  };
}
