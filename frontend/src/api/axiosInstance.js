import axios from "axios";

export const axiosInstance = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 10000
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== "/login") {
      window.dispatchEvent(new Event("mybank:unauthorized"));
    }
    return Promise.reject({
      message: error.response?.data?.message || "Unable to complete the request",
      status: error.response?.status
    });
  }
);
