import { apiClient } from './apiClient';

export const organizerApi = {
  // Auth
  login: (payload: { identifier: string; password: string }) =>
    apiClient.post('/organizer-portal/auth/login', payload).then((r) => r.data.data),
  demoLogin: () =>
    apiClient.post('/organizer-portal/auth/demo-login').then((r) => r.data.data),
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName?: string;
    city?: string;
    state?: string;
  }) => apiClient.post('/organizer-portal/auth/register', payload).then((r) => r.data.data),
  logout: (allDevices = false) =>
    apiClient.post('/organizer-portal/auth/logout', { allDevices }).then((r) => r.data),
  me: () => apiClient.get('/organizer-portal/auth/me').then((r) => r.data.data),
  forgotPassword: (email: string) =>
    apiClient.post('/organizer-portal/auth/forgot-password', { email }).then((r) => r.data.data),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiClient.post('/organizer-portal/auth/reset-password', payload).then((r) => r.data),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiClient.patch('/organizer-portal/auth/me/password', payload).then((r) => r.data),

  // Dashboard
  getDashboard: (params?: Record<string, string>) =>
    apiClient.get('/organizer-portal/dashboard', { params }).then((r) => r.data.data),

  // Profile
  getProfile: () => apiClient.get('/organizer-portal/profile').then((r) => r.data.data),
  updateProfile: (payload: Record<string, unknown>) =>
    apiClient.put('/organizer-portal/profile', payload).then((r) => r.data.data),
  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append('photo', file);
    return apiClient
      .post('/organizer-portal/profile/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data);
  },

  // Referral Code
  getReferralCode: () => apiClient.get('/organizer-portal/referral-code').then((r) => r.data.data),

  // Referrals
  listReferrals: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/referrals', { params }).then((r) => r.data.data),
  createReferral: (payload: Record<string, unknown>) =>
    apiClient.post('/organizer-portal/referrals', payload).then((r) => r.data.data),
  getReferralDetail: (id: string) =>
    apiClient.get(`/organizer-portal/referrals/${id}`).then((r) => r.data.data),
  addReferralNote: (id: string, note: string) =>
    apiClient.patch(`/organizer-portal/referrals/${id}/notes`, { note }).then((r) => r.data.data),

  // Weddings
  // Dynamic Event Types & Events
  listEventTypes: () => apiClient.get('/event-types').then((r) => r.data.data),
  listWeddings: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/weddings', { params }).then((r) => r.data.data),
  getWeddingDetail: (id: string) =>
    apiClient.get(`/organizer-portal/weddings/${id}`).then((r) => r.data.data),
  reviewWedding: (id: string, payload: { status: string; remarks?: string }) =>
    apiClient.patch(`/organizer-portal/weddings/${id}/review`, payload).then((r) => r.data.data),
  lookupUserByPhone: (phone: string) =>
    apiClient.post('/organizer-portal/users/lookup', { phone }).then((r) => r.data.data),
  createWedding: (payload: Record<string, unknown>) =>
    apiClient.post('/organizer-portal/weddings', payload).then((r) => r.data.data),
  getReminders: () =>
    apiClient.get('/organizer-portal/reminders').then((r) => r.data.data),

  // Onboarding
  getOnboarding: () => apiClient.get('/organizer-portal/onboarding').then((r) => r.data.data),

  // Earnings & Commissions
  getEarnings: () => apiClient.get('/organizer-portal/earnings').then((r) => r.data.data),
  listCommissions: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/commissions', { params }).then((r) => r.data.data),
  getCommissionDetail: (id: string) =>
    apiClient.get(`/organizer-portal/commissions/${id}`).then((r) => r.data.data),
  exportCommissionsCsv: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/commissions/export', { params, responseType: 'blob' }).then((r) => r.data),

  // Settlements
  getSettlementBalance: () =>
    apiClient.get('/organizer-portal/settlements/balance').then((r) => r.data.data),
  listSettlements: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/settlements', { params }).then((r) => r.data.data),
  createSettlement: (payload: { requestedAmount: number; remarks?: string }) =>
    apiClient.post('/organizer-portal/settlements', payload).then((r) => r.data.data),
  cancelSettlement: (id: string) =>
    apiClient.patch(`/organizer-portal/settlements/${id}/cancel`).then((r) => r.data.data),

  // Payments
  listPayments: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/payments', { params }).then((r) => r.data.data),

  // Notifications
  listNotifications: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/notifications', { params }).then((r) => r.data.data),
  markNotificationRead: (id: string) =>
    apiClient.patch(`/organizer-portal/notifications/${id}/read`).then((r) => r.data.data),
  markAllNotificationsRead: () =>
    apiClient.patch('/organizer-portal/notifications/read-all').then((r) => r.data.data),

  // Support
  listSupportTickets: (params?: Record<string, unknown>) =>
    apiClient.get('/organizer-portal/support', { params }).then((r) => r.data.data),
  createSupportTicket: (payload: Record<string, unknown>) =>
    apiClient.post('/organizer-portal/support', payload).then((r) => r.data.data),
  replySupportTicket: (id: string, note: string) =>
    apiClient.post(`/organizer-portal/support/${id}/reply`, { note }).then((r) => r.data.data),

  // Settings
  getSettings: () => apiClient.get('/organizer-portal/settings').then((r) => r.data.data),
  updateSettings: (payload: Record<string, unknown>) =>
    apiClient.put('/organizer-portal/settings', payload).then((r) => r.data.data),
};
