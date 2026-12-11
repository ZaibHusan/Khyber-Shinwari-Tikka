
import axios from "axios";

function resolveBackendUrl() {
  const envUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:9000/api";
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (
      host &&
      host !== "localhost" &&
      host !== "127.0.0.1" &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envUrl)
    ) {
      return envUrl.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${host}`);
    }
  }
  return envUrl;
}

const BACKEND_URL = resolveBackendUrl();

const api = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Let Axios/browser handle multipart boundaries
    if (config.data instanceof FormData) {
      config.headers.delete("Content-Type");
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
