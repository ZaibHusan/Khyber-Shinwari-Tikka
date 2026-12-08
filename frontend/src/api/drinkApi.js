import api from './axiosInstance';

// Fetch all available drinks (supports optional ?type)
export const getDrinksApi = (type = '') => {
  return api.get('/drinks', type ? { params: { type } } : undefined);
};