import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io = null;
let tableNamespace = null;

// Extract cookie value from raw Socket.io handshake headers
const getCookieValue = (cookieHeader = '', name = 'token') => {
  const parts = String(cookieHeader).split(';');
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return '';
};

export const initSocket = (httpServer, isAllowedOrigin) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    },
  });

  // Authenticate Admin JWT cookie on default admin namespace
  io.use((socket, next) => {
    try {
      const token = getCookieValue(socket.handshake.headers?.cookie, 'token');
      if (!token) return next(new Error('Unauthorized'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
      if (decoded.role !== 'admin') return next(new Error('Unauthorized'));

      socket.admin = decoded;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('admin-room');
  });

  // Public namespace for dining-table QR guests (read-only live table updates)
  tableNamespace = io.of('/table');
  tableNamespace.on('connection', (socket) => {
    const rawTableId = String(socket.handshake.query?.tableId || '').trim();
    if (/^[a-f0-9]{24}$/i.test(rawTableId)) {
      socket.join(`table:${rawTableId}`);
    }
  });

  return io;
};

export const emitNewWebOrder = (order) => {
  if (!io || !order) return;
  io.to('admin-room').emit('new_web_order', order);
};

export const emitOrderUpdated = (order) => {
  if (!io || !order) return;
  io.to('admin-room').emit('order_updated', order);
};

export const emitOrderDeleted = (orderId) => {
  if (!io || !orderId) return;
  io.to('admin-room').emit('order_deleted', { _id: String(orderId) });
};

export const emitTableUpdated = (tableId, payload = {}) => {
  if (!tableNamespace || !tableId) return;
  tableNamespace.to(`table:${String(tableId)}`).emit('table_updated', {
    tableId: String(tableId),
    ...payload,
  });
};

export const emitTableRequestCreated = (request) => {
  if (!io || !request) return;
  io.to('admin-room').emit('table_request_created', request);
};

export const emitTableRequestResolved = (payload) => {
  if (!io || !payload) return;
  io.to('admin-room').emit('table_request_resolved', payload);
};

export const emitTablePaymentChoice = (payload) => {
  if (!io || !payload) return;
  io.to('admin-room').emit('table_payment_choice', payload);
};
