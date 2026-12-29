import axios from 'axios';
import ENV, { isApiConfigured } from '../config/env';
import { ENDPOINTS } from '../constants/endpoints';
import { secureStorage } from '../storage/secureStorage';
import { parseApiError } from '../utils/errorHandler';

let sessionExpiredHandler = null;
let isRefreshing = false;
let refreshSubscribers = [];

export const registerSessionExpiredHandler = (handler) => {
  sessionExpiredHandler = handler;
};

const notifyRefreshSubscribers = (newToken) => {
  refreshSubscribers.forEach((callback) => callback(newToken));
  refreshSubscribers = [];
};

const addRefreshSubscriber = (callback) => {
  refreshSubscribers.push(callback);
};

const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: ENV.API_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    if (!isApiConfigured()) {
      return Promise.reject(
        new Error(
          'API_BASE_URL is not configured. Copy .env.example to .env and set your Event Organizer Backend URL.',
        ),
      );
    }

    const tokens = await secureStorage.getTokens();
    if (tokens?.accessToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;

    if (
      error?.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.LOGIN) &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.REFRESH_TOKEN)
    ) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          addRefreshSubscriber((newToken) => {
            if (!newToken) {
              reject(error);
              return;
            }
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            resolve(apiClient(originalRequest));
          });
        });
      }

      isRefreshing = true;

      try {
        const tokens = await secureStorage.getTokens();
        if (!tokens?.refreshToken) {
          throw new Error('No refresh token available');
        }

        const refreshResponse = await axios.post(
          `${ENV.API_BASE_URL}${ENDPOINTS.AUTH.REFRESH_TOKEN}`,
          { refreshToken: tokens.refreshToken },
          { timeout: ENV.API_TIMEOUT_MS },
        );

        const nextAccessToken = refreshResponse?.data?.data?.accessToken || refreshResponse?.data?.accessToken;
        const nextRefreshToken =
          refreshResponse?.data?.data?.refreshToken || refreshResponse?.data?.refreshToken || tokens.refreshToken;

        if (!nextAccessToken) {
          throw new Error('Refresh response did not include accessToken');
        }

        await secureStorage.saveTokens({
          accessToken: nextAccessToken,
          refreshToken: nextRefreshToken,
        });

        notifyRefreshSubscribers(nextAccessToken);
        originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        notifyRefreshSubscribers(null);
        await secureStorage.clearTokens();
        if (typeof sessionExpiredHandler === 'function') {
          sessionExpiredHandler();
        }
        return Promise.reject(parseApiError(refreshError));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(parseApiError(error));
  },
);

/**
 * Extracts payload cleanly whether backend wraps responses in `{ data: ... }` or returns directly.
 */
export const unwrapResponse = (response) => {
  if (response?.data && Object.prototype.hasOwnProperty.call(response.data, 'data')) {
    return response.data.data;
  }
  return response?.data;
};

export default apiClient;
