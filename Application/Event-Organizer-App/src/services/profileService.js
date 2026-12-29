import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const profileService = {
  async getProfile(signal) {
    const response = await apiClient.get(ENDPOINTS.PROFILE.GET, { signal });
    return unwrapResponse(response);
  },

  async updateProfile(payload) {
    const response = await apiClient.put(ENDPOINTS.PROFILE.UPDATE, payload);
    return unwrapResponse(response);
  },

  async uploadProfilePhoto(asset) {
    const formData = new FormData();
    formData.append('photo', {
      uri: asset.uri,
      type: asset.type || 'image/jpeg',
      name: asset.fileName || `profile_${Date.now()}.jpg`,
    });

    const response = await apiClient.post(ENDPOINTS.PROFILE.UPLOAD_PHOTO, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapResponse(response);
  },
};
