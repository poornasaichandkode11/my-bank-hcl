import { axiosInstance } from "../../api/axiosInstance.js";

export const adminService = {
  listCustomers: (params) => axiosInstance.get("/admin/customers", { params }),
  getCustomer: (customerId) => axiosInstance.get(`/admin/customers/${encodeURIComponent(customerId)}`),
  getCustomerTransactions: (customerId, params) =>
    axiosInstance.get(`/admin/customers/${encodeURIComponent(customerId)}/transactions`, { params }),
  updateCustomerRole: (customerId, role) =>
    axiosInstance.patch(`/admin/customers/${encodeURIComponent(customerId)}/role`, { role })
};
