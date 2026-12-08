import api from './axiosInstance';

// Fetch all active categories sorted by displayOrder
export const getCategoriesApi = () => {
  return api.get('/categories');
};