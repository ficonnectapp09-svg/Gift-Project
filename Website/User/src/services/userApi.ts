import { apiClient } from './apiClient';

export const userApi = {
  // Public Invitation, QR & Contribution (no login required to view)
  getPublicEvent: (slug: string, ref?: string) =>
    apiClient
      .get(`/public/events/${encodeURIComponent(slug)}`, { params: ref ? { ref } : undefined })
      .then((r) => r.data.data),
  validateQr: (qrInput: string) =>
    apiClient.post('/public/qr/validate', { qrInput }).then((r) => r.data.data),
  contributePublic: (slug: string, payload: Record<string, unknown>) =>
    apiClient.post(`/public/events/${encodeURIComponent(slug)}/contribute`, payload).then((r) => r.data.data),
  verifyPayment: (slug: string, payload: { providerOrderId: string; providerPaymentId: string; providerSignature: string }) =>
    apiClient.post(`/public/events/${encodeURIComponent(slug)}/verify-payment`, payload).then((r) => r.data.data),
  trackReferral: (code: string, channel: string) =>
    apiClient.post(`/referrals/${encodeURIComponent(code)}/track`, { channel }).then((r) => r.data.data),

  // Auth
  login: (identifier: string, password: string, inviteCtx?: { slug?: string; referralCode?: string; invitationToken?: string }) =>
    apiClient.post('/auth/login', { identifier, password, ...inviteCtx }).then((r) => r.data.data),
  demoLogin: () =>
    apiClient.post('/auth/demo-login').then((r) => r.data.data),
  register: (payload: { name: string; email: string; phone?: string; password: string; slug?: string; referralCode?: string; invitationToken?: string }) =>
    apiClient.post('/auth/register', payload).then((r) => r.data.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.patch('/auth/me/password', { currentPassword, newPassword }).then((r) => r.data),
  forgotPassword: (identifier: string) =>
    apiClient.post('/auth/forgot-password', { identifier }).then((r) => r.data.data),
  resetPassword: (payload: { identifier: string; otp: string; newPassword: string }) =>
    apiClient.post('/auth/reset-password', payload).then((r) => r.data.data),
  requestPhoneChange: (payload: { currentPassword: string; newPhone: string }) =>
    apiClient.post('/user-portal/profile/phone-change/request', payload).then((r) => r.data.data),
  verifyPhoneChange: (otp: string) =>
    apiClient.post('/user-portal/profile/phone-change/verify', { otp }).then((r) => r.data.data),

  // User Portal (authenticated)
  getDashboard: () => apiClient.get('/user-portal/dashboard').then((r) => r.data.data),
  getInvitations: () => apiClient.get('/user-portal/invitations').then((r) => r.data.data),
  saveInvitation: (slug: string) =>
    apiClient.post(`/user-portal/invitations/${encodeURIComponent(slug)}/save`).then((r) => r.data.data),
  unsaveInvitation: (slug: string) =>
    apiClient.delete(`/user-portal/invitations/${encodeURIComponent(slug)}/save`).then((r) => r.data.data),
  rsvpInvitation: (slug: string, rsvpStatus: 'accepted' | 'declined' | 'maybe', attendeeCount = 1) =>
    apiClient.post(`/user-portal/invitations/${encodeURIComponent(slug)}/rsvp`, { rsvpStatus, attendeeCount }).then((r) => r.data.data),
  getEvents: () => apiClient.get('/user-portal/events').then((r) => r.data.data),
  getContributions: (params?: Record<string, string>) =>
    apiClient.get('/user-portal/contributions', { params }).then((r) => r.data.data),
  getFamilyHistory: () => apiClient.get('/user-portal/families/history').then((r) => r.data.data),
  exportContributions: (format: 'xlsx' | 'pdf') =>
    apiClient.get('/user-portal/contributions/export', { params: { format }, responseType: 'blob' }).then((r) => r.data),
  getReceipt: (id: string) => apiClient.get(`/user-portal/contributions/${id}/receipt`).then((r) => r.data.data),
  getNotifications: () => apiClient.get('/user-portal/notifications').then((r) => r.data.data),
  markNotificationRead: (id: string) =>
    apiClient.patch(`/user-portal/notifications/${id}/read`).then((r) => r.data.data),
  markAllNotificationsRead: () =>
    apiClient.post('/user-portal/notifications/read-all').then((r) => r.data),
  getProfile: () => apiClient.get('/user-portal/profile').then((r) => r.data.data),
  updateProfile: (payload: Record<string, unknown>) =>
    apiClient.patch('/user-portal/profile', payload).then((r) => r.data.data),

  // Dynamic Event Owner Lifecycle & Gift Relationships
  getEventTypes: () => apiClient.get('/event-types').then((r) => r.data.data),
  registerEvent: (payload: Record<string, unknown>) =>
    apiClient.post('/user-portal/events/register', payload).then((r) => r.data.data),
  getMyEvents: () => apiClient.get('/user-portal/my-events').then((r) => r.data.data),
  getMyEventHistoryDetail: (id: string) =>
    apiClient.get(`/user-portal/my-events/${encodeURIComponent(id)}/history`).then((r) => r.data.data),
  exportEventReport: (id: string, format: 'pdf' | 'xlsx') =>
    apiClient.get(`/user-portal/my-events/${encodeURIComponent(id)}/report`, { params: { format }, responseType: 'blob' }).then((r) => r.data),
  getGiftsReceived: (params?: Record<string, string>) =>
    apiClient.get('/user-portal/gifts-received', { params }).then((r) => r.data.data),
  getFamilyRelationships: () =>
    apiClient.get('/user-portal/relationships/families').then((r) => r.data.data),
  getPersonRelationships: () =>
    apiClient.get('/user-portal/relationships/persons').then((r) => r.data.data),
  claimContribution: (payload: { transactionId: string; phone?: string }) =>
    apiClient.post('/user-portal/contributions/claim', payload).then((r) => r.data.data),
};
