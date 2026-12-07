import api from './api';

export const getAdminOrdersApi = (params = {}) => {
  return api.get('/orders/admin', { params });
};

export const updateOrderStatusApi = (id, payload) => {
  return api.patch(`/orders/${id}/status`, payload);
};

export const verifyOrderPaymentApi = (id, paymentStatus) => {
  return api.patch(`/orders/${id}/payment`, { paymentStatus });
};

export const toggleBlockCustomerApi = (phone, isBlocked) => {
  return api.patch(`/orders/customer/${encodeURIComponent(phone)}/block`, {
    isBlocked,
  });
};
