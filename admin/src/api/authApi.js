import api from "./api";

export const verifyAuthApi = () => {
  return api.get("/auth/verify");
};

export const loginAuthApi = (credentials) => {
  return api.post("/auth/login", credentials);
};

export const logoutAuthApi = () => {
  return api.post("/auth/logout");
};
