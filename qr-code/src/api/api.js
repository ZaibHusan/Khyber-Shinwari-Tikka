import axios from 'axios';

export function resolveBackendUrl() {
  const envUrl = String(import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/$/, '');
  if (envUrl) {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (
        host &&
        host !== 'localhost' &&
        host !== '127.0.0.1' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envUrl)
      ) {
        return envUrl.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${host}`);
      }
    }
    return envUrl;
  }

  if (typeof window !== 'undefined') {
    const { hostname, protocol } = window.location;
    if (hostname === 'table.shinwaritikka.com' || hostname.endsWith('.shinwaritikka.com')) {
      return 'https://api.shinwaritikka.com/api';
    }
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return `${protocol}//${hostname}:9000/api`;
    }
  }
  return 'http://localhost:9000/api';
}

export function resolveSocketOrigin() {
  return resolveBackendUrl().replace(/\/api\/?$/, '');
}

const api = axios.create({
  baseURL: resolveBackendUrl(),
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
