import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

export const TOKEN_STORAGE_KEY = 'bloomrakshak_token';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const token =
      window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
      window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/demo-samples/')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

export function extractApiError(err) {
  if (axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
    return { code: 'REQUEST_CANCELLED', message: 'Request cancelled', status: 499 };
  }
  const resp = err?.response?.data;
  if (resp) {
    return {
      code: resp.code || 'INTERNAL_ERROR',
      message: resp.message || 'Server error',
      status: err.response.status,
      details: resp.details,
    };
  }
  return {
    code: err?.code === 'ECONNABORTED' ? 'SERVICE_TIMEOUT' : 'NETWORK_ERROR',
    message: err?.message || 'Unable to reach backend server',
    status: 0,
  };
}
