import apiClient, { unwrapResponse } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const supportService = {
  async getTickets(params = {}, signal) {
    const response = await apiClient.get(ENDPOINTS.SUPPORT.LIST, { params, signal });
    return unwrapResponse(response);
  },

  async getTicketById(id, signal) {
    const response = await apiClient.get(ENDPOINTS.SUPPORT.DETAIL(id), { signal });
    return unwrapResponse(response);
  },

  async createTicket({ subject, category, priority, message, attachments = [] }) {
    if (attachments.length > 0) {
      const formData = new FormData();
      formData.append('subject', subject);
      formData.append('category', category);
      if (priority) {
        formData.append('priority', priority);
      }
      formData.append('message', message);
      attachments.forEach((file, index) => {
        formData.append('attachments', {
          uri: file.uri,
          type: file.type || 'image/jpeg',
          name: file.fileName || `attachment_${index}.jpg`,
        });
      });

      const response = await apiClient.post(ENDPOINTS.SUPPORT.CREATE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return unwrapResponse(response);
    }

    const response = await apiClient.post(ENDPOINTS.SUPPORT.CREATE, {
      subject,
      category,
      priority,
      message,
    });
    return unwrapResponse(response);
  },

  async replyToTicket(id, { message, attachments = [] }) {
    if (attachments.length > 0) {
      const formData = new FormData();
      formData.append('message', message);
      attachments.forEach((file, index) => {
        formData.append('attachments', {
          uri: file.uri,
          type: file.type || 'image/jpeg',
          name: file.fileName || `reply_attachment_${index}.jpg`,
        });
      });

      const response = await apiClient.post(ENDPOINTS.SUPPORT.REPLY(id), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return unwrapResponse(response);
    }

    const response = await apiClient.post(ENDPOINTS.SUPPORT.REPLY(id), { message });
    return unwrapResponse(response);
  },
};
