import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const familyService = {
  async getFamilies(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.FAMILIES.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getFamilyById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.FAMILIES.DETAIL(id), { signal });
    return unwrapResponse(response);
  },
};
