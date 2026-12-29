import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const commissionService = {
  async getSummary(signal) {
    const response = await apiClient.get(ENDPOINTS.COMMISSIONS.SUMMARY, { signal });
    return unwrapResponse(response);
  },

  async getCommissions(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.COMMISSIONS.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getCommissionById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.COMMISSIONS.DETAIL(id), { signal });
    return unwrapResponse(response);
  },
};
