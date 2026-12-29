import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const referralService = {
  async getSummary(signal) {
    const response = await apiClient.get(ENDPOINTS.REFERRALS.SUMMARY, { signal });
    return unwrapResponse(response);
  },

  async getReferrals(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.REFERRALS.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getReferralById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.REFERRALS.DETAIL(id), { signal });
    return unwrapResponse(response);
  },
};
