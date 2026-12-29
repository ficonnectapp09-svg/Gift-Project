import { apiClient, unwrapData } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const familyApi = {
  getDashboard: () => apiClient.get(ENDPOINTS.FAMILY.DASHBOARD).then(unwrapData),
  getWedding: () => apiClient.get(ENDPOINTS.FAMILY.WEDDING).then(unwrapData),
  getGuests: (params?: Record<string, unknown>) =>
    apiClient.get(ENDPOINTS.FAMILY.GUESTS, { params }).then(unwrapData),
  createGuest: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.GUESTS, payload).then(unwrapData),
  updateGuest: (id: string, payload: Record<string, unknown>) =>
    apiClient.put(ENDPOINTS.FAMILY.GUEST_BY_ID(id), payload).then(unwrapData),
  getMoiCards: (params?: Record<string, unknown>) =>
    apiClient.get(ENDPOINTS.FAMILY.MOI_CARDS, { params }).then(unwrapData),
  generateMoiCardBatch: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.MOI_CARD_BATCHES, payload).then(unwrapData),
  updateMoiCardStatus: (id: string, status: string) =>
    apiClient.patch(ENDPOINTS.FAMILY.MOI_CARD_STATUS(id), { status }).then(unwrapData),
  getMoiTransactions: (params?: Record<string, unknown>) =>
    apiClient.get(ENDPOINTS.FAMILY.MOI_TRANSACTIONS, { params }).then(unwrapData),
  getCollectors: () => apiClient.get(ENDPOINTS.FAMILY.COLLECTORS).then(unwrapData),
  createCollector: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.COLLECTORS, payload).then(unwrapData),
  updateCollectorStatus: (id: string, status: string) =>
    apiClient.patch(ENDPOINTS.FAMILY.COLLECTOR_STATUS(id), { status }).then(unwrapData),
  getGifts: () => apiClient.get(ENDPOINTS.FAMILY.GIFTS).then(unwrapData),
  createGift: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.GIFTS, payload).then(unwrapData),
  getGoldGifts: () => apiClient.get(ENDPOINTS.FAMILY.GOLD_GIFTS).then(unwrapData),
  createGoldGift: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.GOLD_GIFTS, payload).then(unwrapData),
  getHoneymoon: () => apiClient.get(ENDPOINTS.FAMILY.HONEYMOON).then(unwrapData),
  createHoneymoon: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.HONEYMOON, payload).then(unwrapData),
  getEvents: () => apiClient.get(ENDPOINTS.FAMILY.EVENTS).then(unwrapData),
  createEvent: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.EVENTS, payload).then(unwrapData),
  getInvitations: () => apiClient.get(ENDPOINTS.FAMILY.INVITATIONS).then(unwrapData),
  createInvitation: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.INVITATIONS, payload).then(unwrapData),
  updateInvitation: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch(ENDPOINTS.FAMILY.INVITATION_BY_ID(id), payload).then(unwrapData),
  revokeInvitation: (id: string) =>
    apiClient.post(ENDPOINTS.FAMILY.INVITATION_REVOKE(id)).then(unwrapData),
  sendInvitation: (id: string) =>
    apiClient.post(ENDPOINTS.FAMILY.INVITATION_SEND(id)).then(unwrapData),
  getInvitationAnalytics: () =>
    apiClient.get(ENDPOINTS.FAMILY.INVITATIONS_ANALYTICS).then(unwrapData),
  getRecipients: (params?: Record<string, unknown>) =>
    apiClient.get(ENDPOINTS.FAMILY.INVITATION_RECIPIENTS, { params }).then(unwrapData),
  importRecipients: (contacts: Array<Record<string, unknown>>) =>
    apiClient.post(ENDPOINTS.FAMILY.INVITATION_RECIPIENTS, { contacts }).then(unwrapData),
  updateRecipient: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch(ENDPOINTS.FAMILY.INVITATION_RECIPIENT_BY_ID(id), payload).then(unwrapData),
  deleteRecipient: (id: string) =>
    apiClient.delete(ENDPOINTS.FAMILY.INVITATION_RECIPIENT_BY_ID(id)).then(unwrapData),
  bulkSendRecipients: (payload: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.INVITATION_RECIPIENTS_BULK_SEND, payload).then(unwrapData),
  resendRecipient: (id: string, payload?: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.FAMILY.INVITATION_RECIPIENT_RESEND(id), payload || {}).then(unwrapData),
  confirmRecipientShareStatus: (id: string, payload: Record<string, unknown>) =>
    apiClient.post(`/family-portal/invitations/recipients/${id}/share-status`, payload).then(unwrapData),
  lookupUser: (payload: { phone?: string; giftId?: string }) =>
    apiClient.post(ENDPOINTS.FAMILY.USERS_LOOKUP, payload).then(unwrapData),
  getReferrals: () => apiClient.get(ENDPOINTS.FAMILY.REFERRALS).then(unwrapData),
  generateReferral: (payload?: { memberName?: string }) =>
    apiClient.post(ENDPOINTS.FAMILY.REFERRALS_GENERATE, payload || {}).then(unwrapData),
  getRsvp: () => apiClient.get(ENDPOINTS.FAMILY.RSVP).then(unwrapData),
  getAttendance: () => apiClient.get(ENDPOINTS.FAMILY.ATTENDANCE).then(unwrapData),
  checkInGuest: (guestId: string) =>
    apiClient.post(ENDPOINTS.FAMILY.ATTENDANCE_CHECKIN(guestId)).then(unwrapData),
  getReports: () => apiClient.get(ENDPOINTS.FAMILY.REPORTS).then(unwrapData),
  lookupPortalUser: (query: string) =>
    apiClient.post('/family-portal/lookup-user', { query }).then(unwrapData),
  onboardSecondFamily: (payload: Record<string, unknown>) =>
    apiClient.post('/family-portal/onboard-second-family', payload).then(unwrapData),
  getLifetimeGiftsGiven: (params?: Record<string, unknown>) =>
    apiClient.get('/family-portal/lifetime/gifts-given', { params }).then(unwrapData),
  getLifetimeGiftsReceived: (params?: Record<string, unknown>) =>
    apiClient.get('/family-portal/lifetime/gifts-received', { params }).then(unwrapData),
  getLifetimeRelationships: (params?: Record<string, unknown>) =>
    apiClient.get('/family-portal/lifetime/relationships', { params }).then(unwrapData),
};

export const collectorApi = {
  getDashboard: () => apiClient.get(ENDPOINTS.COLLECTOR.DASHBOARD).then(unwrapData),
  getWedding: () => apiClient.get(ENDPOINTS.COLLECTOR.WEDDING).then(unwrapData),
  getProfile: () => apiClient.get(ENDPOINTS.COLLECTOR.PROFILE).then(unwrapData),
  verifyQrToken: (qrToken: string) =>
    apiClient.post(ENDPOINTS.COLLECTOR.SCAN_VERIFY, { qrToken }).then(unwrapData),
  submitCollection: (payload: Record<string, unknown>, idempotencyKey: string) =>
    apiClient
      .post(ENDPOINTS.COLLECTOR.TRANSACTIONS, payload, {
        headers: { 'X-Idempotency-Key': idempotencyKey },
      })
      .then(unwrapData),
  getTransactions: (params?: Record<string, unknown>) =>
    apiClient.get(ENDPOINTS.COLLECTOR.TRANSACTIONS, { params }).then(unwrapData),
  getDailyReport: () => apiClient.get(ENDPOINTS.COLLECTOR.DAILY_REPORT).then(unwrapData),
};

export const familyLifecycleApi = {
  getMyActiveEvents: () => apiClient.get(ENDPOINTS.FAMILY.MY_ACTIVE_EVENTS).then(unwrapData),
  getCompletionCheck: () => apiClient.get(ENDPOINTS.FAMILY.COMPLETION_CHECK).then(unwrapData),
  completeEvent: () => apiClient.post(ENDPOINTS.FAMILY.COMPLETE_EVENT).then(unwrapData),
  getSettlements: () => apiClient.get(ENDPOINTS.FAMILY.SETTLEMENTS).then(unwrapData),
};

export const notificationsApi = {
  list: () => apiClient.get(ENDPOINTS.NOTIFICATIONS.LIST).then(unwrapData),
  markRead: (id: string) => apiClient.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(id)).then(unwrapData),
  markAllRead: () => apiClient.post(ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ).then(unwrapData),
};
