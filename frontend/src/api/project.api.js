import api from "./axios";

export const getProjects = async (archived = false) => {
  const { data } = await api.get("/projects", {
    params: archived ? { archived: true } : {},
  });
  return data;
};

export const createProject = async (projectData) => {
  const { data } = await api.post("/projects", projectData);
  return data;
};

export const updateProject = async (projectId, projectData) => {
  const { data } = await api.put(`/projects/${projectId}`, projectData);
  return data;
};

export const archiveProject = async (projectId) => {
  const { data } = await api.patch(`/projects/${projectId}/archive`);
  return data;
};

export const restoreProject = async (projectId) => {
  const { data } = await api.patch(`/projects/${projectId}/restore`);
  return data;
};
