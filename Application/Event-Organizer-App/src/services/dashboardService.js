import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const dashboardService = {
  async getOverview(signal) {
    const response = await apiClient.get(ENDPOINTS.DASHBOARD.OVERVIEW, { signal });
    return unwrapResponse(response);
  },
};
