import { io } from 'socket.io-client';

function resolveSocketOrigin() {
  let raw = import.meta.env.VITE_BACKEND_URL || 'http://localhost:9000';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (
      host &&
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(raw)
    ) {
      raw = raw.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${host}`);
    }
  }
  try {
    return new URL(raw, window.location.origin).origin;
  } catch {
    return raw.replace(/\/api\/?$/i, '').replace(/\/$/, '');
  }
}

let socketInstance = null;

export function getAdminSocket() {
  if (!socketInstance) {
    socketInstance = io(resolveSocketOrigin(), {
      withCredentials: true,
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }
  return socketInstance;
}

export function disconnectAdminSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
