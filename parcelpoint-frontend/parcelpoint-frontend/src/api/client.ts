import axios, { type AxiosError, type AxiosResponse } from 'axios';
import { tokenStorage } from '../utils/storage';

// Centralised API configuration. Set VITE_API_BASE_URL in .env (see .env.example).
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || 'https://parcelpoint.onrender.com/api/v1';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  // Render free instances can take a while to wake up.
  timeout: 60_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

function extractMessage(error: AxiosError): string {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return 'Cannot reach the server. Check your connection and try again.';
  }

  let data: unknown = error.response.data;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      /* not JSON */
    }
  }

  const detail = (data as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string' && detail) return detail;
  if (Array.isArray(detail)) {
    // FastAPI validation errors: [{ loc: [...], msg: '...' }]
    return detail
      .map((d: { loc?: unknown[]; msg?: string }) => {
        const field = Array.isArray(d.loc) ? d.loc.filter((p) => p !== 'body').join('.') : '';
        return field ? `${field}: ${d.msg ?? 'invalid'}` : d.msg ?? 'invalid';
      })
      .join('; ');
  }
  if (error.response.status === 403) return 'You do not have permission to do that.';
  if (error.response.status === 404) return 'The requested item was not found.';
  if (error.response.status >= 500) return 'The server ran into a problem. Please try again shortly.';
  return error.message || 'Request failed.';
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status ?? 0;
    const isLoginAttempt = Boolean(error.config?.url?.startsWith('/auth/login'));
    if (status === 401 && tokenStorage.get() && !isLoginAttempt) {
      unauthorizedHandler?.();
    }
    return Promise.reject(new ApiError(extractMessage(error), status));
  },
);

export const unwrap = <T>(request: Promise<AxiosResponse<T>>): Promise<T> => request.then((r) => r.data);

/** Removes undefined / empty-string params so optional filters are not sent to the backend. */
export function cleanParams<T extends Record<string, unknown>>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as Partial<T>;
}

export const errorMessage = (e: unknown): string =>
  e instanceof Error ? e.message : 'Something went wrong. Please try again.';
