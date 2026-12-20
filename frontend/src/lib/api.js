import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const client = axios.create({ baseURL: BASE_URL });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("ksp_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem("ksp_token");
      localStorage.removeItem("ksp_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const login = (username, password) =>
  client.post("/api/auth/login", { username, password }).then((r) => r.data);

export const register = (username, email, password, role = "investigator") =>
  client.post("/api/auth/register", { username, email, password, role }).then((r) => r.data);

export const runQuery = (question, conversation_history = [], conversation_id = null, document_ids = null, force_documents = false) =>
  client
    .post("/query/", { question, conversation_history, conversation_id, document_ids, force_documents })
    .then((r) => r.data);

export const uploadDocument = (file, onProgress) => {
  const form = new FormData();
  form.append("file", file);
  return client
    .post("/documents/upload", form, {
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    })
    .then((r) => r.data);
};

export const getDocuments = () => client.get("/documents/").then((r) => r.data);

export const deleteDocument = (id) => client.delete(`/documents/${id}`).then((r) => r.data);

export const getConversations = () => client.get("/conversations/").then((r) => r.data);

export const deleteConversation = (id) =>
  client.delete(`/conversations/${id}`).then((r) => r.data);

export const getConversation = (id) =>
  client.get(`/conversations/${id}`).then((r) => r.data);

export const getHotspots = (limit = 10) =>
  client.get("/analytics/hotspots", { params: { limit } }).then((r) => r.data);

export const getTrends = (district) =>
  client.get("/analytics/trends", { params: district ? { district } : {} }).then((r) => r.data);

export const getByDistrict = () => client.get("/analytics/by-district").then((r) => r.data);

export const getCrimeTypes = () => client.get("/analytics/crime-types").then((r) => r.data);

export const getNetwork = (crime_type, district) =>
  client
    .get("/analytics/network", { params: { crime_type, district } })
    .then((r) => r.data);

export const exportPdf = (conversation, query_results) =>
  client
    .post(
      "/export/pdf",
      { conversation, query_results },
      { responseType: "blob" }
    )
    .then((r) => r.data);

export const getStats = () => client.get("/stats").then((r) => r.data);
export const getHealth = () => client.get("/health").then((r) => r.data);
export const createCrime = (caseData) =>
  client.post("/crimes/", caseData).then((r) => r.data);