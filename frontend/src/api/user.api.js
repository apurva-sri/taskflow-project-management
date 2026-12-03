import api from "./axios";

export const getUsers = async () => {
  const { data } = await api.get("/users");
  return data;
};

export const createManager = async (managerData) => {
  const { data } = await api.post("/users/managers", managerData);
  return data;
};
