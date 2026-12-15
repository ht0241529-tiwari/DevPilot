import { apiRequest, axiosInstance } from "./axios";

export const authApi = {
  me: () => apiRequest(axiosInstance.get("/api/auth/me")),
  logout: () => apiRequest(axiosInstance.post("/api/auth/logout")),
};

export function getGithubLoginUrl() {
  return `${axiosInstance.defaults.baseURL}/oauth2/authorization/github`;
}
