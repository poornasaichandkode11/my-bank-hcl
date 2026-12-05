import { axiosInstance } from "../../api/axiosInstance.js";

export const beneficiaryService = {
  getBeneficiaries: () => axiosInstance.get("/beneficiaries"),
  getAvailableAccounts: () => axiosInstance.get("/beneficiaries/available-accounts"),
  createBeneficiary: (beneficiary) => axiosInstance.post("/beneficiaries", beneficiary),
  updateBeneficiary: (id, changes) => axiosInstance.patch(`/beneficiaries/${encodeURIComponent(id)}`, changes),
  deactivateBeneficiary: (id) => axiosInstance.delete(`/beneficiaries/${encodeURIComponent(id)}`)
};
