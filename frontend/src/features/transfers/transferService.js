import { axiosInstance } from "../../api/axiosInstance.js";

export const transferService = {
  getTransfers: (params = {}) => axiosInstance.get("/transfers", { params }),
  getTransfer: (transferRequestId) =>
    axiosInstance.get(`/transfers/${encodeURIComponent(transferRequestId)}`),
  createTransfer: (data, idempotencyKey) =>
    axiosInstance.post("/transfers", data, { headers: { "Idempotency-Key": idempotencyKey } }),
  resendOtp: (transferRequestId) =>
    axiosInstance.post(`/transfers/${encodeURIComponent(transferRequestId)}/otp`),
  verifyOtp: (transferRequestId, otp) =>
    axiosInstance.post(`/transfers/${encodeURIComponent(transferRequestId)}/verify`, { otp })
};
