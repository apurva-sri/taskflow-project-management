import api from "./axios";

export const getProjectTasks = async (projectId) => {
  const { data } = await api.get(`/projects/${projectId}/tasks`);
  return data;
};

export const listTasks = async (params = {}) => {
  const { data } = await api.get("/tasks", { params });
  return data;
};

export const getMyTasks = async (params = {}) => {
  const { data } = await api.get("/my-tasks", { params });
  return data;
};

export const bulkUpdateTasks = async (taskIds, action) => {
  const { data } = await api.post("/tasks/bulk", { taskIds, action });
  return data;
};

export const exportTasksCsv = async (params = {}) => {
  const response = await api.get("/tasks/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const createTask = async (projectId, taskData) => {
  const { data } = await api.post(`/projects/${projectId}/tasks`, taskData);
  return data;
};

export const getTaskById = async (taskId) => {
  const { data } = await api.get(`/tasks/${taskId}`);
  return data;
};

export const updateTask = async (taskId, taskData) => {
  const { data } = await api.put(`/tasks/${taskId}`, taskData);
  return data;
};

export const changeTaskStatus = async (taskId, status) => {
  const { data } = await api.patch(`/tasks/${taskId}/status`, { status });
  return data;
};

export const assignTaskUsers = async (taskId, userIds) => {
  const { data } = await api.put(`/tasks/${taskId}/assignees`, { userIds });
  return data;
};

export const addTaskDependency = async (taskId, blockedByTaskId) => {
  const { data } = await api.post(`/tasks/${taskId}/dependencies`, {
    blockedByTaskId,
  });
  return data;
};

export const removeTaskDependency = async (taskId, blockedByTaskId) => {
  const { data } = await api.delete(
    `/tasks/${taskId}/dependencies/${blockedByTaskId}`,
  );
  return data;
};

export const deleteTask = async (taskId) => {
  const { data } = await api.delete(`/tasks/${taskId}`);
  return data;
};

export const getTaskComments = async (taskId) => {
  const { data } = await api.get(`/tasks/${taskId}/comments`);
  return data;
};

export const addTaskComment = async (taskId, content) => {
  const { data } = await api.post(`/tasks/${taskId}/comments`, { content });
  return data;
};

export const getTaskHistory = async (taskId) => {
  const { data } = await api.get(`/tasks/${taskId}/history`);
  return data;
};
