import { axiosInstance } from "../../api/axiosInstance.js";

export const accountService = {
  getAccounts: () => axiosInstance.get("/accounts"),
  getTransactions: (accountId, params = {}) =>
    axiosInstance.get(`/accounts/${encodeURIComponent(accountId)}/transactions`, { params })
};
