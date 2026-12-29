import apiClient, { unwrapData } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const collectorService = {
  async getDashboard(signal) {
    const res = await apiClient.get(ENDPOINTS.COLLECTOR.DASHBOARD, { signal });
    return unwrapData(res);
  },

  async getAssignedWedding(signal) {
    const res = await apiClient.get(ENDPOINTS.COLLECTOR.ASSIGNED_WEDDING, { signal });
    return unwrapData(res);
  },

  /**
   * Sends scanned QR token to backend for cryptographic & permission validation.
   * Never trusts client-side QR contents without backend verification.
   */
  async verifyQrToken(payload) {
    const res = await apiClient.post(ENDPOINTS.COLLECTOR.SCAN_VERIFY, payload);
    return unwrapData(res);
  },

  /**
   * Records a Moi collection with an explicit idempotency key to prevent duplicate submissions.
   */
  async submitCollection(payload, idempotencyKey) {
    const res = await apiClient.post(ENDPOINTS.COLLECTOR.COLLECTIONS, payload, {
      headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : undefined,
    });
    return unwrapData(res);
  },

  async getCollections(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.COLLECTOR.COLLECTIONS, { params, signal });
    return unwrapData(res);
  },

  async getCollectionById(id, signal) {
    const res = await apiClient.get(ENDPOINTS.COLLECTOR.COLLECTION_BY_ID(id), { signal });
    return unwrapData(res);
  },

  async getDailyReport(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.COLLECTOR.DAILY_REPORT, { params, signal });
    return unwrapData(res);
  },

  async getProfile(signal) {
    const res = await apiClient.get(ENDPOINTS.COLLECTOR.PROFILE, { signal });
    return unwrapData(res);
  },
};
