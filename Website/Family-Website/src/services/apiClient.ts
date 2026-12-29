import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ENDPOINTS } from '../constants/endpoints';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const TOKEN_KEYS = {
  ACCESS: 'family_web_access_token',
  REFRESH: 'family_web_refresh_token',
};

export const tokenStorage = {
  getAccess: () => sessionStorage.getItem(TOKEN_KEYS.ACCESS),
  getRefresh: () => sessionStorage.getItem(TOKEN_KEYS.REFRESH),
  setTokens: (accessToken?: string, refreshToken?: string) => {
    if (accessToken) sessionStorage.setItem(TOKEN_KEYS.ACCESS, accessToken);
    if (refreshToken) sessionStorage.setItem(TOKEN_KEYS.REFRESH, refreshToken);
  },
  clear: () => {
    sessionStorage.removeItem(TOKEN_KEYS.ACCESS);
    sessionStorage.removeItem(TOKEN_KEYS.REFRESH);
    sessionStorage.removeItem('family_active_wedding_id');
  },
};

export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now() + 5000;
    }
    return false;
  } catch {
    return true;
  }
}

let sessionExpiredCallback: (() => void) | null = null;
let refreshPromise: Promise<string> | null = null;

export function registerSessionExpiredHandler(cb: () => void) {
  sessionExpiredCallback = cb;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const activeWeddingId = sessionStorage.getItem('family_active_wedding_id');
  if (activeWeddingId) {
    config.headers['x-wedding-id'] = activeWeddingId;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.LOGIN) &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.REFRESH)
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = tokenStorage.getRefresh();
            if (!refreshToken) {
              throw new Error('Missing refresh token');
            }
            const res = await axios.post(
              `${API_BASE_URL}${ENDPOINTS.AUTH.REFRESH}`,
              { refreshToken },
              { withCredentials: true }
            );
            const payload = res.data?.data ?? res.data;
            tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
            return payload.accessToken as string;
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const nextToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        tokenStorage.clear();
        sessionExpiredCallback?.();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export function unwrapData<T = unknown>(res: { data?: { data?: T } | T }): T {
  const d = res?.data as { data?: T } | undefined;
  return (d && typeof d === 'object' && 'data' in d ? d.data : d) as T;
}

export function extractErrorMessage(err: unknown): string {
  if (!err) return 'An unexpected error occurred.';
  if (typeof err === 'string') return err;
  const ax = err as AxiosError<{ message?: string }>;
  if (ax.response?.data?.message) return ax.response.data.message;
  if (ax.message === 'Network Error') return 'Unable to reach the Wedding Platform server.';
  return ax.message || 'Request failed.';
}
