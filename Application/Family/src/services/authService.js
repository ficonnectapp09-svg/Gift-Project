import apiClient, { unwrapData } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const authService = {
  async login(credentials) {
    const res = await apiClient.post(ENDPOINTS.AUTH.LOGIN, credentials);
    return unwrapData(res);
  },

  async getMe() {
    const res = await apiClient.get(ENDPOINTS.AUTH.ME);
    return unwrapData(res);
  },

  async logout() {
    try {
      await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
    } catch {
      // Clear local session regardless of network errors
    }
  },

  async changePassword(payload) {
    const res = await apiClient.patch(ENDPOINTS.AUTH.CHANGE_PASSWORD, payload);
    return unwrapData(res);
  },

  async forgotPassword(payload) {
    const res = await apiClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
    return unwrapData(res);
  },

  async resetPassword(payload) {
    const res = await apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, payload);
    return unwrapData(res);
  },
};
