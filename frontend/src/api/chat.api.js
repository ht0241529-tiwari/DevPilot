import { apiRequest, axiosInstance } from "./axios";

export const chatApi = {
  createSession: (repositoryId, title) => apiRequest(axiosInstance.post("/api/chat/sessions", { repositoryId, title })),
  listSessions: (repositoryId) => apiRequest(axiosInstance.get("/api/chat/sessions", { params: { repositoryId } })),
  getMessages: (sessionId) => apiRequest(axiosInstance.get(`/api/chat/sessions/${sessionId}`)),
};
