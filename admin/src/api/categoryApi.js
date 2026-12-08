import api from "./api";

export const getAdminCategoriesApi = () => {
  return api.get("/categories/admin");
};

export const createCategoryApi = (formData) => {
  return api.post("/categories", formData);
};

export const updateCategoryApi = (id, formData) => {
  return api.put(`/categories/${id}`, formData);
};

export const reorderCategoriesApi = (orderedIds) => {
  return api.patch("/categories/reorder", { orderedIds });
};

export const deleteCategoryApi = (id, params = {}) => {
  return api.delete(`/categories/${id}`, { params });
};
