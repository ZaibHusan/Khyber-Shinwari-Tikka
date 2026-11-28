import api from "./api";

export const getAdminDrinksApi = (type = "") => {
  return api.get("/drinks/admin", {
    params: type ? { type } : {},
  });
};

export const createDrinkApi = (formData) => {
  return api.post("/drinks", formData);
};

export const updateDrinkApi = (id, formData) => {
  return api.put(`/drinks/${id}`, formData);
};

export const deleteDrinkApi = (id) => {
  return api.delete(`/drinks/${id}`);
};
