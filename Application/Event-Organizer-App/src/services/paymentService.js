import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const paymentService = {
  async getPayments(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.PAYMENTS.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getPaymentById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.PAYMENTS.DETAIL(id), { signal });
    return unwrapResponse(response);
  },
};
