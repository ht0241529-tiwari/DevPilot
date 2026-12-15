import axios from "axios";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
}

export const axiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const message = data?.message ?? data?.error ?? error.message ?? "Request failed";
    return Promise.reject(new ApiError(status, message));
  },
);

export async function apiRequest(request) {
  const response = await request;
  return response.status === 204 ? undefined : response.data;
}
