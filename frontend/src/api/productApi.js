import api from './axiosInstance';

// Fetch all available products (supports optional ?category, ?meatType, ?search)
export const getProductsApi = (params = {}) => {
  return api.get('/products', { params });
};

// Fetch single product details by ID
export const getProductByIdApi = (id) => {
  return api.get(`/products/${id}`);
};