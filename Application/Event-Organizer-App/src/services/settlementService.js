import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const settlementService = {
  async getSummary(signal) {
    const response = await apiClient.get(ENDPOINTS.SETTLEMENTS.SUMMARY, { signal });
    return unwrapResponse(response);
  },

  async getSettlements(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.SETTLEMENTS.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getSettlementById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.SETTLEMENTS.DETAIL(id), { signal });
    return unwrapResponse(response);
  },

  async requestSettlement(payload) {
    const response = await apiClient.post(ENDPOINTS.SETTLEMENTS.CREATE, payload);
    return unwrapResponse(response);
  },
};
