import api from './axiosInstance';

// Fetch all active deals (supports optional ?search)
export const getDealsApi = (params = {}) => {
  return api.get('/deals', { params });
};

// Fetch single deal details by ID
export const getDealByIdApi = (id) => {
  return api.get(`/deals/${id}`);
};