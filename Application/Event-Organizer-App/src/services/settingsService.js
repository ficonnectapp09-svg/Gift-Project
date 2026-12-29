import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const settingsService = {
  async getPreferences(signal) {
    const response = await apiClient.get(ENDPOINTS.SETTINGS.PREFERENCES, { signal });
    return unwrapResponse(response);
  },

  async updatePreferences(preferences) {
    const response = await apiClient.put(ENDPOINTS.SETTINGS.PREFERENCES, preferences);
    return unwrapResponse(response);
  },
};
