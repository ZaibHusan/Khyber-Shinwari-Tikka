import api from './axiosInstance';

export const getStoreSettingsApi = () => {
  return api.get('/settings');
};

export const getCategoriesApi = () => {
  return api.get('/categories');
};

export const getProductsApi = (params = {}) => {
  return api.get('/products', { params });
};

export const getDrinksApi = () => {
  return api.get('/drinks');
};

export const getDealsApi = () => {
  return api.get('/deals');
};
