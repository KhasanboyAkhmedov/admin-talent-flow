import type { ApiErrorPayload, AuthUser, LoginResponse } from './types';

const TOKEN_KEY = 'talentFlowAdminToken';
const USER_KEY = 'talentFlowAdminUser';

export class ApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(status: number, message: string, payload?: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

const urlFor = (path: string) => {
  const API_BASE_URL = import.meta.env.VITE_API_URL;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};

const detailToMessage = (payload: ApiErrorPayload | unknown, fallback: string) => {
  if (!payload || typeof payload !== 'object') return fallback;
  const data = payload as ApiErrorPayload;

  if (typeof data.detail === 'string') return data.detail;
  if (typeof data.message === 'string') return data.message;
  if (typeof data.error === 'string') return data.error;
  if (data.detail && typeof data.detail === 'object') return JSON.stringify(data.detail);

  return fallback;
};

export const readStoredAuth = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const userJson = localStorage.getItem(USER_KEY);
  if (!token || !userJson) return null;

  try {
    return { token, user: JSON.parse(userJson) as AuthUser };
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

export const storeAuth = (token: string, user: AuthUser) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export async function login(username: string, password: string) {
  const body = new URLSearchParams();
  body.set('username', username.trim());
  body.set('password', password);

  const response = await fetch(urlFor('/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    credentials: 'include',
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(response.status, detailToMessage(payload, 'Login failed.'), payload);
  }

  const data = (await response.json()) as LoginResponse;
  if (!data.access_token || !data.user) {
    throw new ApiError(500, 'Login response is missing access token or user profile.');
  }

  return data;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(urlFor(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload = text ? JSON.parse(text) as unknown : null;

  if (!response.ok) {
    throw new ApiError(response.status, detailToMessage(payload, `Request failed with status ${response.status}.`), payload);
  }

  return payload as T;
}

export const queryString = (params: Record<string, string | number | boolean | undefined | null>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const value = search.toString();
  return value ? `?${value}` : '';
};

export const studentTestBaseUrl = () =>
  import.meta.env.VITE_STUDENT_TEST_BASE_URL?.trim() || `${window.location.origin.replace(/:\d+$/, ':5173')}/test`;
