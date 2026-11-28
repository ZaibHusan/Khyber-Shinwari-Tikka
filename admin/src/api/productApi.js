import api from "./api";

export const getAdminProductsApi = (params = {}) => {
  return api.get("/products/admin", { params });
};

export const createProductApi = (formData) => {
  return api.post("/products", formData);
};

export const updateProductApi = (id, formData) => {
  return api.put(`/products/${id}`, formData);
};

export const deleteProductApi = (id) => {
  return api.delete(`/products/${id}`);
};