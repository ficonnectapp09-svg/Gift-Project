import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  withCredentials: true,
});

let refreshPromise: Promise<string> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function registerSessionExpiredHandler(cb: () => void) {
  sessionExpiredHandler = cb;
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('user_web_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (
      error?.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/')
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = localStorage.getItem('user_web_refresh_token');
            if (!refreshToken) {
              throw new Error('Missing refresh token');
            }
            const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken }, { withCredentials: true });
            const payload = res.data?.data ?? res.data;
            if (payload?.accessToken) localStorage.setItem('user_web_token', payload.accessToken);
            if (payload?.refreshToken) localStorage.setItem('user_web_refresh_token', payload.refreshToken);
            return payload.accessToken as string;
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const nextToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalRequest);
      } catch {
        localStorage.removeItem('user_web_token');
        localStorage.removeItem('user_web_refresh_token');
        if (sessionExpiredHandler) sessionExpiredHandler();
      }
    }
    return Promise.reject(error);
  }
);
