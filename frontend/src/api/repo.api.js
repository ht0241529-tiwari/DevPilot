import { apiRequest, axiosInstance } from "./axios";

export const repoApi = {
  list: (refresh = true) => apiRequest(axiosInstance.get("/api/repos", { params: { refresh } })),
  get: (id) => apiRequest(axiosInstance.get(`/api/repos/${id}`)),
  startIndex: (id) => apiRequest(axiosInstance.post(`/api/repos/${id}/index`)),
  cancelIndex: (id) => apiRequest(axiosInstance.post(`/api/repos/${id}/cancel-index`)),
  indexStatus: (id) => apiRequest(axiosInstance.get(`/api/repos/${id}/status`)),
};
