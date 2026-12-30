import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const ACCESS_TOKEN_KEY = 'moi_organizer_access_token';
const REFRESH_TOKEN_KEY = 'moi_organizer_refresh_token';

export const tokenStorage = {
  getAccessToken: () => sessionStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => sessionStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken: string, refreshToken?: string) => {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },
  clear: () => {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/organizer-portal/auth/login') &&
      !originalRequest.url?.includes('/organizer-portal/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          const refreshToken = tokenStorage.getRefreshToken();
          refreshPromise = axios
            .post(`${API_BASE_URL}/organizer-portal/auth/refresh`, { refreshToken }, { withCredentials: true, timeout: 15000 })
            .then((res) => {
              const newAccess = res.data?.data?.accessToken as string | undefined;
              const newRefresh = res.data?.data?.refreshToken as string | undefined;
              if (newAccess) {
                tokenStorage.setTokens(newAccess, newRefresh);
                return newAccess;
              }
              return null;
            })
            .catch(() => {
              tokenStorage.clear();
              return null;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const nextToken = await refreshPromise;
        if (nextToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${nextToken}`;
          return apiClient(originalRequest);
        }
      } catch {
        tokenStorage.clear();
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; details?: { path?: string; message?: string }[] } | undefined;
    if (data && typeof data === 'object') {
      if (data.details && Array.isArray(data.details) && data.details.length > 0) {
        return `${data.message || 'Validation failed'}: ${data.details
          .map((d) => `${d.path ? `${d.path}: ` : ''}${d.message}`)
          .join(', ')}`;
      }
      if (data.message) return data.message;
    }
    return err.message || 'Request failed';
  }
  return err instanceof Error ? err.message : 'Unexpected error occurred';
}
