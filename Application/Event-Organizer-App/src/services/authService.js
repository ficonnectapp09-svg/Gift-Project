import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const authService = {
  async login({ identifier, password }) {
    const response = await apiClient.post(ENDPOINTS.AUTH.LOGIN, {
      identifier,
      password,
    });
    return unwrapResponse(response);
  },

  async logout() {
    const response = await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
    return unwrapResponse(response);
  },

  async restoreSession(signal) {
    const response = await apiClient.get(ENDPOINTS.AUTH.SESSION, { signal });
    return unwrapResponse(response);
  },

  async forgotPassword({ identifier }) {
    const response = await apiClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, {
      identifier,
    });
    return unwrapResponse(response);
  },

  async resetPassword({ token, identifier, otp, newPassword }) {
    const response = await apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, {
      token,
      identifier,
      otp,
      newPassword,
    });
    return unwrapResponse(response);
  },

  async changePassword({ currentPassword, newPassword }) {
    const response = await apiClient.post(ENDPOINTS.AUTH.CHANGE_PASSWORD, {
      currentPassword,
      newPassword,
    });
    return unwrapResponse(response);
  },
};
