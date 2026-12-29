import axios from 'axios';
import { ENV } from '../config/env';
import { ENDPOINTS } from '../constants/endpoints';
import { secureStorage } from '../storage/secureStorage';

let sessionExpiredHandler = null;
let refreshPromise = null;

export const registerSessionExpiredHandler = (handler) => {
  sessionExpiredHandler = handler;
};

const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: ENV.REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    const token = await secureStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.LOGIN) &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.REFRESH)
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = await secureStorage.getRefreshToken();
            if (!refreshToken) {
              throw new Error('Missing refresh token');
            }
            const res = await axios.post(`${ENV.API_BASE_URL}${ENDPOINTS.AUTH.REFRESH}`, {
              refreshToken,
            });
            const payload = res.data?.data || res.data;
            await secureStorage.setTokens(payload.accessToken, payload.refreshToken || refreshToken);
            return payload.accessToken;
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const nextToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        await secureStorage.clearTokens();
        if (sessionExpiredHandler) {
          sessionExpiredHandler();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export const unwrapData = (res) => res?.data?.data ?? res?.data;

export default apiClient;
