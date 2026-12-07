import api from './axiosInstance';

export const placeOrderApi = (payload) => {
  return api.post('/orders', payload);
};

export const trackOrderApi = (orderCode) => {
  return api.get(`/orders/track/${encodeURIComponent(orderCode)}`);
};

export const getCustomerProfileApi = (phone) => {
  return api.get(`/orders/customer/${encodeURIComponent(phone)}`);
};
