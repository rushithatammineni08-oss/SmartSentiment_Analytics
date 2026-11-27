import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:5000/api",
  timeout: 30000,
});

export const getDashboardStats = () =>
  api.get("/dashboard/stats");

export const getHistory = () =>
  api.get("/history?limit=50");

export const analyzeText = (text) =>
  api.post("/analyze", { text });

export const analyzeBatch = (formData) =>
  api.post("/batch-analyze", formData);

export const getBatchHistory = () =>
  api.get("/batch-history");

export const downloadBatchCSV = (id) =>
  api.get(`/batch-export/${id}`, { responseType: "blob" });

export const downloadBatchPDF = (id) =>
  api.get(`/batch-pdf/${id}`, { responseType: "blob" });

export const getEvaluationRecords = (limit = 100) =>
  api.get(`/evaluation/records?limit=${limit}`);

export const verifyEvaluationRecord = (id, actualSentiment) =>
  api.patch(`/evaluation/verify/${id}`, {
    actual_sentiment: actualSentiment,
  });

export const getEvaluationMetrics = () =>
  api.get("/evaluation/metrics");

export default api;
