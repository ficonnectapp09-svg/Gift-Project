import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const notificationService = {
  async getNotifications(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.NOTIFICATIONS.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async markAsRead(id) {
    const response = await apiClient.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
    return unwrapResponse(response);
  },

  async markAllAsRead() {
    const response = await apiClient.patch(ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
    return unwrapResponse(response);
  },
};
