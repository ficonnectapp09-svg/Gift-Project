import apiClient, { unwrapData } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const notificationService = {
  async getNotifications(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.NOTIFICATIONS.LIST, { params, signal });
    return unwrapData(res);
  },

  async markAsRead(id) {
    const res = await apiClient.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
    return unwrapData(res);
  },

  async markAllRead() {
    const res = await apiClient.post(ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
    return unwrapData(res);
  },
};
