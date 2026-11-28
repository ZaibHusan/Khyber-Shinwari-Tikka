import api from './api';

export const getAdminDealsApi = (params = {}) => {
  return api.get('/deals/admin', { params });
};

export const createDealApi = (formData) => {
  return api.post('/deals', formData);
};

export const updateDealApi = (id, formData) => {
  return api.put(`/deals/${id}`, formData);
};

export const deleteDealApi = (id) => {
  return api.delete(`/deals/${id}`);
};