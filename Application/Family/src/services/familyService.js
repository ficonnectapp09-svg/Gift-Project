import apiClient, { unwrapData } from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const familyService = {
  async getDashboard(signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.DASHBOARD, { signal });
    return unwrapData(res);
  },

  async getWeddingProfile(signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.WEDDING_PROFILE, { signal });
    return unwrapData(res);
  },

  async updateWeddingProfile(payload) {
    const res = await apiClient.put(ENDPOINTS.FAMILY.WEDDING_PROFILE, payload);
    return unwrapData(res);
  },

  // Guests
  async getGuests(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.GUESTS, { params, signal });
    return unwrapData(res);
  },

  async getGuestById(id, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.GUEST_BY_ID(id), { signal });
    return unwrapData(res);
  },

  async getGuestHistory(id, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.GUEST_HISTORY(id), { signal });
    return unwrapData(res);
  },

  async createGuest(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.GUESTS, payload);
    return unwrapData(res);
  },

  async updateGuest(id, payload) {
    const res = await apiClient.put(ENDPOINTS.FAMILY.GUEST_BY_ID(id), payload);
    return unwrapData(res);
  },

  async deleteGuest(id) {
    const res = await apiClient.delete(ENDPOINTS.FAMILY.GUEST_BY_ID(id));
    return unwrapData(res);
  },

  // Moi Cards
  async getMoiCards(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.MOI_CARDS, { params, signal });
    return unwrapData(res);
  },

  async getMoiCardById(id, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.MOI_CARD_BY_ID(id), { signal });
    return unwrapData(res);
  },

  async generateMoiCardBatch(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.MOI_CARD_BATCHES, payload);
    return unwrapData(res);
  },

  async assignMoiCard(cardId, payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.MOI_CARD_ASSIGN(cardId), payload);
    return unwrapData(res);
  },

  async updateMoiCardStatus(cardId, payload) {
    const res = await apiClient.patch(ENDPOINTS.FAMILY.MOI_CARD_STATUS(cardId), payload);
    return unwrapData(res);
  },

  // Moi Collections
  async getCollections(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.MOI_COLLECTIONS, { params, signal });
    return unwrapData(res);
  },

  async getCollectionById(id, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.MOI_COLLECTION_BY_ID(id), { signal });
    return unwrapData(res);
  },

  // Collectors
  async getCollectors(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.COLLECTORS, { params, signal });
    return unwrapData(res);
  },

  async createCollector(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.COLLECTORS, payload);
    return unwrapData(res);
  },

  async updateCollectorStatus(id, payload) {
    const res = await apiClient.patch(ENDPOINTS.FAMILY.COLLECTOR_STATUS(id), payload);
    return unwrapData(res);
  },

  // Gifts, Gold & Honeymoon
  async getGifts(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.GIFTS, { params, signal });
    return unwrapData(res);
  },

  async createGift(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.GIFTS, payload);
    return unwrapData(res);
  },

  async getGoldGifts(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.GOLD_GIFTS, { params, signal });
    return unwrapData(res);
  },

  async createGoldGift(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.GOLD_GIFTS, payload);
    return unwrapData(res);
  },

  async getHoneymoonCampaigns(signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.HONEYMOON, { signal });
    return unwrapData(res);
  },

  async createHoneymoonCampaign(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.HONEYMOON, payload);
    return unwrapData(res);
  },

  // Invitations, RSVP, Attendance & Reports
  async getInvitations(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.INVITATIONS, { params, signal });
    return unwrapData(res);
  },

  async createInvitation(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.INVITATIONS, payload);
    return unwrapData(res);
  },

  async revokeInvitation(id) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.INVITATION_REVOKE(id));
    return unwrapData(res);
  },

  async getInvitationAnalytics() {
    const res = await apiClient.get(ENDPOINTS.FAMILY.INVITATIONS_ANALYTICS);
    return unwrapData(res);
  },

  async lookupUser(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.USERS_LOOKUP, payload);
    return unwrapData(res);
  },

  async generateReferral(payload = {}) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.REFERRALS_GENERATE, payload);
    return unwrapData(res);
  },

  async sendInvitation(id, payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.INVITATION_SEND(id), payload);
    return unwrapData(res);
  },

  async getRecipients(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.INVITATION_RECIPIENTS, { params, signal });
    return unwrapData(res);
  },

  async importRecipients(contacts) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.INVITATION_RECIPIENTS, { contacts });
    return unwrapData(res);
  },

  async updateRecipient(id, payload) {
    const res = await apiClient.patch(ENDPOINTS.FAMILY.INVITATION_RECIPIENT_BY_ID(id), payload);
    return unwrapData(res);
  },

  async deleteRecipient(id) {
    const res = await apiClient.delete(ENDPOINTS.FAMILY.INVITATION_RECIPIENT_BY_ID(id));
    return unwrapData(res);
  },

  async bulkSendRecipients(payload) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.INVITATION_RECIPIENTS_BULK_SEND, payload);
    return unwrapData(res);
  },

  async resendRecipient(id, payload = {}) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.INVITATION_RECIPIENT_RESEND(id), payload);
    return unwrapData(res);
  },

  async confirmRecipientShareStatus(id, payload) {
    const res = await apiClient.post(`/family-portal/invitations/recipients/${id}/share-status`, payload);
    return unwrapData(res);
  },

  async getRsvpSummary(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.RSVP, { params, signal });
    return unwrapData(res);
  },

  async getAttendance(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.ATTENDANCE, { params, signal });
    return unwrapData(res);
  },

  async checkInGuest(guestId, payload = {}) {
    const res = await apiClient.post(ENDPOINTS.FAMILY.ATTENDANCE_CHECKIN(guestId), payload);
    return unwrapData(res);
  },

  async getReports(params = {}, signal) {
    const res = await apiClient.get(ENDPOINTS.FAMILY.REPORTS, { params, signal });
    return unwrapData(res);
  },

  async lookupUser(query) {
    const res = await apiClient.post('/family-portal/lookup-user', { query });
    return unwrapData(res);
  },

  async onboardSecondFamily(payload) {
    const res = await apiClient.post('/family-portal/onboard-second-family', payload);
    return unwrapData(res);
  },

  async getLifetimeGiftsGiven(params = {}, signal) {
    const res = await apiClient.get('/family-portal/lifetime/gifts-given', { params, signal });
    return unwrapData(res);
  },

  async getLifetimeGiftsReceived(params = {}, signal) {
    const res = await apiClient.get('/family-portal/lifetime/gifts-received', { params, signal });
    return unwrapData(res);
  },

  async getLifetimeRelationships(params = {}, signal) {
    const res = await apiClient.get('/family-portal/lifetime/relationships', { params, signal });
    return unwrapData(res);
  },
};
