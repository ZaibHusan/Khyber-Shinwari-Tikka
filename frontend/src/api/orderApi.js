import api from './axiosInstance';

// Submit a new order (supports multipart/form-data for payment screenshot)
export const placeOrderApi = (formData) => {
  return api.post('/orders', formData);
};

// Track an order live by orderCode (e.g. KST-1001)
export const trackOrderApi = (orderCode) => {
  return api.get(`/orders/track/${encodeURIComponent(orderCode)}`);
};

// Look up returning customer info & recent orders by Pakistani phone
export const getCustomerProfileApi = (phone) => {
  return api.get(`/orders/customer/${encodeURIComponent(phone)}`);
};

// Update saved customer name, delivery area & address
export const updateCustomerProfileApi = (phone, payload) => {
  return api.patch(`/orders/customer/${encodeURIComponent(phone)}`, payload);
};
