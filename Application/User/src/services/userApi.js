import { apiClient } from './apiClient';

export const userApi = {
  getPublicEvent: (slug, ref) =>
    apiClient.get(`/public/events/${encodeURIComponent(slug)}`, { params: ref ? { ref } : undefined }).then((r) => r.data.data),
  validateQr: (qrInput) =>
    apiClient.post('/public/qr/validate', { qrInput }).then((r) => r.data.data),
  contributePublic: (slug, payload) =>
    apiClient.post(`/public/events/${encodeURIComponent(slug)}/contribute`, payload).then((r) => r.data.data),
  verifyPayment: (slug, payload) =>
    apiClient.post(`/public/events/${encodeURIComponent(slug)}/verify-payment`, payload).then((r) => r.data.data),
  login: (identifier, password, inviteCtx = {}) =>
    apiClient.post('/auth/login', { identifier, password, ...inviteCtx }).then((r) => r.data.data),
  demoLogin: () => apiClient.post('/auth/demo-login').then((r) => r.data.data),
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data.data),
  forgotPassword: (identifier) => apiClient.post('/auth/forgot-password', { identifier }).then((r) => r.data.data),
  resetPassword: (payload) => apiClient.post('/auth/reset-password', payload).then((r) => r.data.data),
  changePassword: (currentPassword, newPassword) =>
    apiClient.patch('/auth/me/password', { currentPassword, newPassword }).then((r) => r.data),
  requestPhoneChange: (payload) =>
    apiClient.post('/user-portal/profile/phone-change/request', payload).then((r) => r.data.data),
  verifyPhoneChange: (otp) =>
    apiClient.post('/user-portal/profile/phone-change/verify', { otp }).then((r) => r.data.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  getDashboard: () => apiClient.get('/user-portal/dashboard').then((r) => r.data.data),
  getEvents: () => apiClient.get('/user-portal/events').then((r) => r.data.data),
  getInvitations: () => apiClient.get('/user-portal/invitations').then((r) => r.data.data),
  saveInvitation: (slug) =>
    apiClient.post(`/user-portal/invitations/${encodeURIComponent(slug)}/save`).then((r) => r.data.data),
  unsaveInvitation: (slug) =>
    apiClient.delete(`/user-portal/invitations/${encodeURIComponent(slug)}/save`).then((r) => r.data.data),
  rsvpInvitation: (slug, rsvpStatus, attendeeCount = 1) =>
    apiClient.post(`/user-portal/invitations/${encodeURIComponent(slug)}/rsvp`, { rsvpStatus, attendeeCount }).then((r) => r.data.data),
  getContributions: (params) =>
    apiClient.get('/user-portal/contributions', { params }).then((r) => r.data.data),
  getFamilyHistory: () => apiClient.get('/user-portal/families/history').then((r) => r.data.data),
  getReceipt: (id) => apiClient.get(`/user-portal/contributions/${id}/receipt`).then((r) => r.data.data),
  getNotifications: () => apiClient.get('/user-portal/notifications').then((r) => r.data.data),
  markNotificationRead: (id) =>
    apiClient.patch(`/user-portal/notifications/${id}/read`).then((r) => r.data.data),
  markAllNotificationsRead: () =>
    apiClient.post('/user-portal/notifications/read-all').then((r) => r.data),
  getProfile: () => apiClient.get('/user-portal/profile').then((r) => r.data.data),
  updateProfile: (payload) => apiClient.patch('/user-portal/profile', payload).then((r) => r.data.data),
  getEventTypes: () => apiClient.get('/event-types').then((r) => r.data.data),
  registerEvent: (payload) => apiClient.post('/user-portal/events/register', payload).then((r) => r.data.data),
  getMyEvents: () => apiClient.get('/user-portal/my-events').then((r) => r.data.data),
  getMyEventHistoryDetail: (id) =>
    apiClient.get(`/user-portal/my-events/${encodeURIComponent(id)}/history`).then((r) => r.data.data),
  getGiftsReceived: (params) => apiClient.get('/user-portal/gifts-received', { params }).then((r) => r.data.data),
  getFamilyRelationships: () => apiClient.get('/user-portal/relationships/families').then((r) => r.data.data),
  getPersonRelationships: () => apiClient.get('/user-portal/relationships/persons').then((r) => r.data.data),
  claimContribution: (payload) => apiClient.post('/user-portal/contributions/claim', payload).then((r) => r.data.data),
};
