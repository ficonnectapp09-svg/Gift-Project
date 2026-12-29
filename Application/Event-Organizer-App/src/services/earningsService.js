import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const earningsService = {
  async getSummary(signal) {
    const response = await apiClient.get(ENDPOINTS.EARNINGS.SUMMARY, { signal });
    return unwrapResponse(response);
  },

  async getHistory(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.EARNINGS.HISTORY, { params, signal });
    return unwrapResponse(response);
  },
};
