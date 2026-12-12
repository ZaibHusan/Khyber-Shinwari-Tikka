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

// Set or change customer 4-digit PIN
export const setCustomerPinApi = (phone, payload) => {
  return api.post(`/orders/customer/${encodeURIComponent(phone)}/pin`, payload);
};

// Unlock customer profile on a new device using 4-digit PIN
export const unlockCustomerWithPinApi = (phone, pin) => {
  return api.post(`/orders/customer/${encodeURIComponent(phone)}/unlock`, { pin });
};
