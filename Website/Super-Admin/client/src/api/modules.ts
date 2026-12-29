import { apiClient } from './client';
import { ApiEnvelope, AuthUser, DashboardSummary, PaginatedResponse } from '../types';

export const authApi = {
  login: async (email: string, password: string) => {
    const res = await apiClient.post<ApiEnvelope<{ accessToken: string; refreshToken: string; user: AuthUser }>>(
      '/auth/login',
      { email, password }
    );
    return res.data.data;
  },
  me: async () => {
    const res = await apiClient.get<ApiEnvelope<AuthUser>>('/auth/me');
    return res.data.data;
  },
  logout: async () => {
    await apiClient.post('/auth/logout');
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await apiClient.patch('/auth/me/password', { currentPassword, newPassword });
    return res.data;
  },
};

export const dashboardApi = {
  summary: async (params: { startDate?: string; endDate?: string; status?: string }) => {
    const res = await apiClient.get<ApiEnvelope<DashboardSummary>>('/dashboard/summary', { params });
    return res.data.data;
  },
};

export const weddingsApi = {
  list: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/weddings', { params });
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/weddings', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.put(`/weddings/${id}`, payload);
    return res.data.data;
  },
  approve: async (id: string, payload: { status: string; remarks?: string }) => {
    const res = await apiClient.patch(`/weddings/${id}/approval`, payload);
    return res.data.data;
  },
  archive: async (id: string) => {
    const res = await apiClient.delete(`/weddings/${id}`);
    return res.data.data;
  },
  workspace: async (id: string, tab: string) => {
    const res = await apiClient.get(`/weddings/${id}/workspace`, { params: { tab } });
    return res.data.data;
  },
};

export const organizersApi = {
  list: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/organizers', { params });
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/organizers', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.put(`/organizers/${id}`, payload);
    return res.data.data;
  },
  approve: async (id: string, payload: { approvalStatus: string; rejectionReason?: string }) => {
    const res = await apiClient.patch(`/organizers/${id}/approval`, payload);
    return res.data.data;
  },
  details: async (id: string) => {
    const res = await apiClient.get(`/organizers/${id}`);
    return res.data.data;
  },
  evaluateCommission: async (weddingId: string) => {
    const res = await apiClient.post(`/organizers/weddings/${weddingId}/evaluate-commission`);
    return res.data.data;
  },
};

export function createFamiliesApi(side: 'bride' | 'groom') {
  const base = side === 'bride' ? '/bride-families' : '/groom-families';
  return {
    list: async (params: Record<string, unknown>) => {
      const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>(base, { params });
      return res.data.data;
    },
    create: async (payload: Record<string, unknown>) => {
      const res = await apiClient.post(base, { ...payload, familySide: side });
      return res.data.data;
    },
    update: async (id: string, payload: Record<string, unknown>) => {
      const res = await apiClient.put(`${base}/${id}`, payload);
      return res.data.data;
    },
    approve: async (id: string, payload: { approvalStatus: string; notes?: string }) => {
      const res = await apiClient.patch(`${base}/${id}/approval`, payload);
      return res.data.data;
    },
    assignWedding: async (id: string, weddingId: string) => {
      const res = await apiClient.post(`${base}/${id}/assign-wedding`, { weddingId });
      return res.data.data;
    },
    details: async (id: string) => {
      const res = await apiClient.get(`${base}/${id}`);
      return res.data.data;
    },
  };
}

export const brideFamiliesApi = createFamiliesApi('bride');
export const groomFamiliesApi = createFamiliesApi('groom');

export const guestsApi = {
  list: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/guests', { params });
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/guests', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.put(`/guests/${id}`, payload);
    return res.data.data;
  },
  archive: async (id: string) => {
    const res = await apiClient.delete(`/guests/${id}`);
    return res.data.data;
  },
  history: async (id: string) => {
    const res = await apiClient.get(`/guests/${id}/history`);
    return res.data.data;
  },
  exportCsv: async (params: Record<string, unknown>) => {
    const res = await apiClient.get('/guests/export', { params, responseType: 'blob' });
    return res.data as Blob;
  },
};

export const moiCardsApi = {
  list: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/moi-cards', { params });
    return res.data.data;
  },
  batches: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/moi-cards/batches', { params });
    return res.data.data;
  },
  createBatch: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/moi-cards/batches', payload);
    return res.data.data;
  },
  printSheet: async (batchId: string) => {
    const res = await apiClient.get(`/moi-cards/batches/${batchId}/print-sheet`);
    return res.data.data;
  },
  updateStatus: async (id: string, payload: { status: string; reason?: string; assignedGuestId?: string }) => {
    const res = await apiClient.patch(`/moi-cards/${id}/status`, payload);
    return res.data.data;
  },
  replaceCard: async (id: string, reason?: string) => {
    const res = await apiClient.post(`/moi-cards/${id}/replace`, { reason });
    return res.data.data;
  },
  scan: async (payload: { qrPayload?: string; cardId?: string; scanContext?: string; remarks?: string }) => {
    const res = await apiClient.post('/moi-cards/scan', payload);
    return res.data.data;
  },
  scans: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/moi-cards/scans', { params });
    return res.data.data;
  },
};

export const moiTransactionsApi = {
  list: async (params: Record<string, unknown>) => {
    const res = await apiClient.get<ApiEnvelope<PaginatedResponse<Record<string, unknown>>>>('/moi-transactions', { params });
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/moi-transactions', payload);
    return res.data.data;
  },
  updateMeta: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch(`/moi-transactions/${id}`, payload);
    return res.data.data;
  },
  exportCsv: async (params: Record<string, unknown>) => {
    const res = await apiClient.get('/moi-transactions/export', { params, responseType: 'blob' });
    return res.data as Blob;
  },
};

export const giftsApi = {
  categories: async () => (await apiClient.get('/gifts/categories')).data.data,
  createCategory: async (payload: Record<string, unknown>) => (await apiClient.post('/gifts/categories', payload)).data.data,
  vendors: async (params: Record<string, unknown>) => (await apiClient.get('/gifts/vendors', { params })).data.data,
  createVendor: async (payload: Record<string, unknown>) => (await apiClient.post('/gifts/vendors', payload)).data.data,
  products: async (params: Record<string, unknown>) => (await apiClient.get('/gifts/products', { params })).data.data,
  createProduct: async (payload: Record<string, unknown>) => (await apiClient.post('/gifts/products', payload)).data.data,
  registries: async (params: Record<string, unknown>) => (await apiClient.get('/gifts/registries', { params })).data.data,
  createRegistry: async (payload: Record<string, unknown>) => (await apiClient.post('/gifts/registries', payload)).data.data,
  contributions: async (params: Record<string, unknown>) => (await apiClient.get('/gifts/contributions', { params })).data.data,
  addContribution: async (registryId: string, payload: Record<string, unknown>) =>
    (await apiClient.post(`/gifts/registries/${registryId}/contributions`, payload)).data.data,
  updateFulfillment: async (registryId: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/gifts/registries/${registryId}/fulfillment`, payload)).data.data,
};

export const travelApi = {
  partners: async (params: Record<string, unknown>) => (await apiClient.get('/travel/partners', { params })).data.data,
  createPartner: async (payload: Record<string, unknown>) => (await apiClient.post('/travel/partners', payload)).data.data,
  packages: async (params: Record<string, unknown>) => (await apiClient.get('/travel/packages', { params })).data.data,
  createPackage: async (payload: Record<string, unknown>) => (await apiClient.post('/travel/packages', payload)).data.data,
  goals: async (params: Record<string, unknown>) => (await apiClient.get('/travel/goals', { params })).data.data,
  createGoal: async (payload: Record<string, unknown>) => (await apiClient.post('/travel/goals', payload)).data.data,
  contributions: async (params: Record<string, unknown>) => (await apiClient.get('/travel/contributions', { params })).data.data,
  addContribution: async (goalId: string, payload: Record<string, unknown>) =>
    (await apiClient.post(`/travel/goals/${goalId}/contributions`, payload)).data.data,
  updateBooking: async (goalId: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/travel/goals/${goalId}/booking`, payload)).data.data,
};

export const invitationsApi = {
  list: async (params: Record<string, unknown>) => (await apiClient.get('/invitations', { params })).data.data,
  create: async (payload: Record<string, unknown>) => (await apiClient.post('/invitations', payload)).data.data,
  reviewDesign: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/invitations/${id}/design-approval`, payload)).data.data,
  orders: async (params: Record<string, unknown>) => (await apiClient.get('/invitations/orders', { params })).data.data,
  createOrder: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.post(`/invitations/${id}/orders`, payload)).data.data,
  uploadBulkCsv: async (id: string, file: File, familySide: 'bride' | 'groom') => {
    const form = new FormData();
    form.append('file', file);
    form.append('familySide', familySide);
    const res = await apiClient.post(`/invitations/${id}/bulk-addresses`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
  dispatches: async (params: Record<string, unknown>) => (await apiClient.get('/invitations/dispatches', { params })).data.data,
  dispatch: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.post(`/invitations/${id}/dispatch`, payload)).data.data,
  updateDispatchStatus: async (dispatchId: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/invitations/dispatches/${dispatchId}/status`, payload)).data.data,
  processReminders: async (referenceDate?: string) =>
    (await apiClient.post('/invitations/reminders/process', { referenceDate })).data.data,
};

export const collectionExecutivesApi = {
  list: async (params: Record<string, unknown>) => (await apiClient.get('/collection-executives', { params })).data.data,
  create: async (payload: Record<string, unknown>) => (await apiClient.post('/collection-executives', payload)).data.data,
  assignments: async (params: Record<string, unknown>) => (await apiClient.get('/collection-executives/assignments', { params })).data.data,
  assign: async (payload: Record<string, unknown>) => (await apiClient.post('/collection-executives/assignments', payload)).data.data,
  acknowledge: async (assignmentId: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/collection-executives/assignments/${assignmentId}/acknowledge`, payload)).data.data,
  dailyReport: async (id: string, date?: string) =>
    (await apiClient.get(`/collection-executives/${id}/daily-report`, { params: { date } })).data.data,
};

export const financeApi = {
  overview: async () => (await apiClient.get('/finance/overview')).data.data,
  commissionRules: async () => (await apiClient.get('/finance/commission-rules')).data.data,
  createCommissionRule: async (payload: Record<string, unknown>) => (await apiClient.post('/finance/commission-rules', payload)).data.data,
  feeRules: async () => (await apiClient.get('/finance/platform-fee-rules')).data.data,
  createFeeRule: async (payload: Record<string, unknown>) => (await apiClient.post('/finance/platform-fee-rules', payload)).data.data,
  settlementRequests: async (params: Record<string, unknown>) => (await apiClient.get('/finance/settlement-requests', { params })).data.data,
  createSettlementRequest: async (payload: Record<string, unknown>) => (await apiClient.post('/finance/settlement-requests', payload)).data.data,
  reviewSettlementRequest: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/finance/settlement-requests/${id}/review`, payload)).data.data,
  settlementRecords: async (params: Record<string, unknown>) => (await apiClient.get('/finance/settlement-records', { params })).data.data,
  confirmBankPayout: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/finance/settlement-records/${id}/bank-payout`, payload)).data.data,
  refunds: async (params: Record<string, unknown>) => (await apiClient.get('/finance/refunds', { params })).data.data,
  createRefund: async (payload: Record<string, unknown>) => (await apiClient.post('/finance/refunds', payload)).data.data,
  processRefund: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/finance/refunds/${id}/process`, payload)).data.data,
  reconciliations: async (params: Record<string, unknown>) => (await apiClient.get('/finance/reconciliations', { params })).data.data,
  runReconciliation: async (payload: Record<string, unknown>) => (await apiClient.post('/finance/reconciliations', payload)).data.data,
  ledger: async (params: Record<string, unknown>) => (await apiClient.get('/finance/ledger', { params })).data.data,
};

export const reportsApi = {
  preview: async (reportType: string, params: Record<string, unknown>) =>
    (await apiClient.get(`/reports/${reportType}`, { params })).data.data,
  exportFile: async (reportType: string, format: 'csv' | 'xlsx' | 'pdf', params: Record<string, unknown>) => {
    const res = await apiClient.get(`/reports/${reportType}/export`, {
      params: { ...params, format },
      responseType: 'blob',
    });
    return res.data as Blob;
  },
};

export const adminOpsApi = {
  notifications: async (params: Record<string, unknown>) => (await apiClient.get('/notifications', { params })).data.data,
  sendNotification: async (payload: Record<string, unknown>) => (await apiClient.post('/notifications', payload)).data.data,
  markRead: async (id: string) => (await apiClient.patch(`/notifications/${id}/read`)).data.data,
  tickets: async (params: Record<string, unknown>) => (await apiClient.get('/support', { params })).data.data,
  createTicket: async (payload: Record<string, unknown>) => (await apiClient.post('/support', payload)).data.data,
  updateTicket: async (id: string, payload: Record<string, unknown>) => (await apiClient.patch(`/support/${id}`, payload)).data.data,
  users: async (params: Record<string, unknown>) => (await apiClient.get('/users', { params })).data.data,
  createUser: async (payload: Record<string, unknown>) => (await apiClient.post('/users', payload)).data.data,
  updateUser: async (id: string, payload: Record<string, unknown>) => (await apiClient.put(`/users/${id}`, payload)).data.data,
  rolesPermissions: async () => (await apiClient.get('/users/roles-permissions')).data.data,
  upsertRole: async (roleId: string | undefined, payload: Record<string, unknown>) =>
    roleId ? (await apiClient.put(`/users/roles/${roleId}`, payload)).data.data : (await apiClient.post('/users/roles', payload)).data.data,
  settings: async () => (await apiClient.get('/settings')).data.data,
  updateSetting: async (settingKey: string, payload: Record<string, unknown>) =>
    (await apiClient.put(`/settings/${settingKey}`, payload)).data.data,
  auditLogs: async (params: Record<string, unknown>) => (await apiClient.get('/audit-logs', { params })).data.data,
};

export const eventTypesApi = {
  list: async (includeInactive = true) =>
    (await apiClient.get('/event-types', { params: { includeInactive } })).data.data,
  create: async (payload: Record<string, unknown>) => (await apiClient.post('/event-types', payload)).data.data,
  update: async (id: string, payload: Record<string, unknown>) =>
    (await apiClient.patch(`/event-types/${id}`, payload)).data.data,
};

export const goldGiftsApi = {
  rates: async () => (await apiClient.get('/gold-gifts/rates')).data,
  setRate: async (payload: Record<string, unknown>) => (await apiClient.post('/gold-gifts/rates', payload)).data.data,
  list: async (params?: Record<string, unknown>) => (await apiClient.get('/gold-gifts', { params })).data.data,
};
