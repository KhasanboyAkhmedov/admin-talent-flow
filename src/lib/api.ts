import axios, { AxiosError, type AxiosInstance } from 'axios';

const TOKEN_KEY = 'access_token';

const resolveBaseURL = () => {
  const explicit = import.meta.env.VITE_API_URL as string | undefined;
  if (explicit && explicit.trim().length > 0) return explicit;
  // Use Vite proxy (/api) in dev — no CORS preflight overhead.
  if (import.meta.env.DEV) return '/api';
  // Fallback for production builds when env var isn't set.
  return 'http://localhost:8000';
};

export const api: AxiosInstance = axios.create({
  baseURL: resolveBaseURL(),
  // Bearer auth only — no cookies. This avoids CORS preflight on every request.
  withCredentials: false,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers = config.headers ?? {};
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('auth_user');
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  },
);

/**
 * Resolve a possibly-relative URL returned by the backend (e.g.
 * `/uploads/user_avatars/.../foo.jpg`) into something the browser can fetch.
 *
 * In dev we route through the Vite `/api` proxy so the same authenticated
 * origin serves uploads. In production we honor `VITE_API_URL`.
 */
export const resolveAssetUrl = (raw: string | null | undefined): string | undefined => {
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  const base = resolveBaseURL();
  if (base === '/api') return `/api${path}`;
  return `${base.replace(/\/$/, '')}${path}`;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token: string) => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem('auth_user');
};

export const apiErrorMessage = (error: unknown, fallback = 'Something went wrong.'): string => {
  if (!error) return fallback;
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { detail?: unknown; message?: string; error?: string } | undefined;
    if (data) {
      if (typeof data.detail === 'string') return data.detail;
      if (Array.isArray(data.detail) && data.detail.length > 0) {
        const first = data.detail[0] as { msg?: string } | undefined;
        if (first?.msg) return first.msg;
      }
      if (typeof data.message === 'string') return data.message;
      if (typeof data.error === 'string') return data.error;
    }
    if (error.message) return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
};
