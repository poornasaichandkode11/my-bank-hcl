import { axiosInstance } from "../../api/axiosInstance.js";

export const authService = {
  register: (customer) => axiosInstance.post("/auth/register", customer),
  login: (customerId, password) => axiosInstance.post("/auth/login", { customerId, password }),
  logout: () => axiosInstance.post("/auth/logout"),
  getCurrentUser: () => axiosInstance.get("/auth/me")
};
