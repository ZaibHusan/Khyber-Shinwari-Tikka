import api from './api';

export const getAdminOrdersApi = (params = {}) => {
  return api.get('/orders/admin', { params });
};

export const getDashboardStatsApi = (period = 'today') => {
  return api.get('/orders/admin/dashboard-stats', { params: { period } });
};

export const createLocalOrderApi = (payload) => {
  return api.post('/orders/admin/local', payload);
};

export const appendOrderItemsApi = (id, payload) => {
  return api.patch(`/orders/admin/${id}/items`, payload);
};

export const getAdminCustomersApi = (params = {}) => {
  return api.get('/orders/admin/customers', { params });
};

export const updateOrderStatusApi = (id, payload) => {
  return api.patch(`/orders/${id}/status`, payload);
};

export const verifyOrderPaymentApi = (id, paymentStatusOrPayload) => {
  const body =
    typeof paymentStatusOrPayload === 'string'
      ? { paymentStatus: paymentStatusOrPayload }
      : paymentStatusOrPayload;
  return api.patch(`/orders/${id}/payment`, body);
};

export const toggleBlockCustomerApi = (phone, isBlocked) => {
  return api.patch(`/orders/customer/${encodeURIComponent(phone)}/block`, {
    isBlocked,
  });
};
