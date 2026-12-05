import { axiosInstance } from "../../api/axiosInstance.js";

export const accountService = {
  getAccounts: () => axiosInstance.get("/accounts"),
  openAccount: (data) => axiosInstance.post("/accounts", data),
  deposit: (accountId, amountPaise, idempotencyKey) =>
    axiosInstance.post(
      `/accounts/${encodeURIComponent(accountId)}/deposits`,
      { amountPaise },
      { headers: { "Idempotency-Key": idempotencyKey } }
    ),
  withdraw: (accountId, amountPaise, idempotencyKey) =>
    axiosInstance.post(
      `/accounts/${encodeURIComponent(accountId)}/withdrawals`,
      { amountPaise },
      { headers: { "Idempotency-Key": idempotencyKey } }
    ),
  getTransactions: (accountId, params = {}) =>
    axiosInstance.get(`/accounts/${encodeURIComponent(accountId)}/transactions`, { params })
};
