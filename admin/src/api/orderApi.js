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

export const deleteOrderApi = (id) => {
  return api.delete(`/orders/${id}`);
};

export const markOrderRefundedApi = (id, refundNote = '') => {
  return api.patch(`/orders/${id}/refund`, { refundNote });
};

export const retryOrderKpraApi = (id) => {
  return api.post(`/orders/${id}/kpra-retry`);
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

export const resetCustomerPinApi = (phone) => {
  return api.delete(`/orders/customer/${encodeURIComponent(phone)}/pin`);
};

export const deleteCustomerApi = (phone) => {
  return api.delete(`/orders/customer/${encodeURIComponent(phone)}`);
};

// QR Table Ordering Admin APIs
export const getPendingTableRequestsApi = () => {
  return api.get('/table/admin/pending-requests');
};

export const approveTableRequestApi = (requestId, payload = {}) => {
  return api.post(`/table/admin/requests/${requestId}/approve`, payload);
};

export const rejectTableRequestApi = (requestId, reason = '') => {
  return api.post(`/table/admin/requests/${requestId}/reject`, { reason });
};

export const rotateTableCodeApi = (tableId) => {
  return api.post(`/table/admin/${tableId}/rotate-code`);
};
