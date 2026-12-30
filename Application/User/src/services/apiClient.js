import axios from 'axios';
import { Platform } from 'react-native';
import Config from 'react-native-config';
import * as Keychain from 'react-native-keychain';

let BASE_URL = Config.API_BASE_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
});

let sessionExpiredHandler = null;
let refreshPromise = null;

export function registerSessionExpiredHandler(cb) {
  sessionExpiredHandler = cb;
}

async function getStoredBundle() {
  try {
    const creds = await Keychain.getGenericPassword({ service: 'user_mobile_auth' });
    if (!creds?.password) return null;
    if (creds.password.startsWith('{')) {
      return JSON.parse(creds.password);
    }
    return { accessToken: creds.password, refreshToken: null };
  } catch {
    return null;
  }
}

export async function getStoredToken() {
  const bundle = await getStoredBundle();
  return bundle?.accessToken || null;
}

export async function setStoredToken(accessToken, refreshToken = null) {
  try {
    if (accessToken) {
      await Keychain.setGenericPassword('token', JSON.stringify({ accessToken, refreshToken }), {
        service: 'user_mobile_auth',
      });
    } else {
      await Keychain.resetGenericPassword({ service: 'user_mobile_auth' });
    }
  } catch {
    // ignore keychain errors in test environment
  }
}

apiClient.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    if (
      Platform.OS === 'android' &&
      !error?.response &&
      originalRequest &&
      !originalRequest._retriedHost &&
      (originalRequest.baseURL || BASE_URL).includes('localhost')
    ) {
      originalRequest._retriedHost = true;
      const fallbackUrl = (originalRequest.baseURL || BASE_URL).replace('localhost', '10.0.2.2');
      BASE_URL = fallbackUrl;
      apiClient.defaults.baseURL = fallbackUrl;
      originalRequest.baseURL = fallbackUrl;
      return apiClient(originalRequest);
    }
    if (
      error?.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/demo-login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const bundle = await getStoredBundle();
            if (!bundle?.refreshToken) throw new Error('No refresh token');
            const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken: bundle.refreshToken });
            const payload = res.data?.data ?? res.data;
            await setStoredToken(payload.accessToken, payload.refreshToken || bundle.refreshToken);
            return payload.accessToken;
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const nextToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalRequest);
      } catch {
        await setStoredToken(null);
        if (sessionExpiredHandler) sessionExpiredHandler();
      }
    }
    return Promise.reject(error);
  }
);
