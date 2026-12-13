import { io } from 'socket.io-client';
import api, { resolveSocketOrigin } from './api';

export const getPublicTablesListApi = () => api.get('/table/public/list');

export const getTableStateApi = (tableId) => api.get(`/table/${tableId}/state`);

export const verifyTableCodeApi = (tableId, code) =>
  api.post(`/table/${tableId}/verify-code`, { code });

export const submitTableRequestApi = (tableId, payload) =>
  api.post(`/table/${tableId}/request`, payload);

export const submitTablePaymentChoiceApi = (tableId, formData) =>
  api.post(`/table/${tableId}/payment-choice`, formData);

export const createTableSocket = (tableId) =>
  io(`${resolveSocketOrigin()}/table`, {
    query: { tableId },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1500,
  });
