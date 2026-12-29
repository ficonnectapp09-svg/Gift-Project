import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const weddingService = {
  async getWeddings(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.WEDDINGS.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getWeddingById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.WEDDINGS.DETAIL(id), { signal });
    return unwrapResponse(response);
  },
};
