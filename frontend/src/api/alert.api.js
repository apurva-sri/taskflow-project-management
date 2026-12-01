import api from "./axios";

export const getAlerts = async () => {
  const { data } = await api.get("/alerts");
  return data;
};

export const dismissAlert = async (taskId) => {
  const { data } = await api.patch(`/alerts/${taskId}/dismiss`);
  return data;
};
