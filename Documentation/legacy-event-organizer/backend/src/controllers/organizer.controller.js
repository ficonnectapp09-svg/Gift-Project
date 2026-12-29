import { getEnv } from '../config/env.js';
import * as organizerService from '../services/organizer.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function setAuthCookies(res, accessToken, refreshToken) {
  const isProd = getEnv().NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export const login = asyncHandler(async (req, res) => {
  const result = await organizerService.loginOrganizer(req.body.identifier, req.body.password, req);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.json({ success: true, data: result });
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.body?.refreshToken || req.cookies?.refreshToken;
  if (!refreshToken) throw new AppError(401, 'Refresh token missing', 'AUTH_MISSING_REFRESH');
  const result = await organizerService.refreshOrganizerTokens(refreshToken);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.json({ success: true, data: result });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = req.body.email || req.body.identifier;
  const data = await organizerService.requestPasswordReset(email, req);
  res.json({ success: true, data });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await organizerService.resetPasswordWithToken(req.body.token, req.body.newPassword, req);
  res.json({ success: true, message: 'Password reset successful. You can now sign in.' });
});

export const validateReferralCode = asyncHandler(async (req, res) => {
  const data = await organizerService.validateReferralCode(req.params.code);
  res.json({ success: true, data });
});

export const logout = asyncHandler(async (req, res) => {
  await organizerService.logoutOrganizer(req.organizer.id, req, Boolean(req.body?.allDevices));
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.organizer.id,
        name: req.organizer.fullName,
        email: req.organizer.email,
        phone: req.organizer.phone,
        userType: 'organizer',
      },
      organizer: req.organizer,
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  await organizerService.changeOrganizerPassword(req.organizer.id, req.body.currentPassword, req.body.newPassword, req);
  res.json({ success: true, message: 'Password updated successfully' });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerDashboard(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const getProfile = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerProfile(req.organizer.id);
  res.json({ success: true, data });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = await organizerService.updateOrganizerProfile(req.organizer.id, req.body, req);
  res.json({ success: true, data });
});

export const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'Photo file is required', 'MISSING_FILE');
  const data = await organizerService.updateOrganizerPhoto(req.organizer.id, `/uploads/${req.file.filename}`, req);
  res.json({ success: true, data });
});

export const getReferralCode = asyncHandler(async (req, res) => {
  const data = await organizerService.getReferralCodeOverview(req.organizer.id, req.get('origin'));
  res.json({ success: true, data });
});

export const listReferrals = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerReferrals(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const createReferral = asyncHandler(async (req, res) => {
  const data = await organizerService.createOrganizerReferral(req.organizer.id, req.organizer.referralCode, req.body, req);
  res.status(201).json({ success: true, data });
});

export const getReferralDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerReferralDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const addReferralNote = asyncHandler(async (req, res) => {
  const data = await organizerService.addReferralFollowUpNote(req.organizer.id, req.params.id, req.body.note, req);
  res.json({ success: true, data });
});

export const listFamilies = asyncHandler(async (req, res) => {
  const data = await organizerService.listReferredFamilies(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const getFamilyDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getReferredFamilyDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const listWeddings = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerWeddings(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const getWeddingDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerWeddingDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const getOnboarding = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerOnboardingTracker(req.organizer.id);
  res.json({ success: true, data });
});

export const getEarnings = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerEarnings(req.organizer.id);
  res.json({ success: true, data });
});

export const listCommissions = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerCommissions(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const exportCommissions = asyncHandler(async (req, res) => {
  const result = await organizerService.listOrganizerCommissions(req.organizer.id, { ...req.query, page: 1, limit: 500 });
  const rows = result.items || [];
  const header = ['Commission Code', 'Wedding Code', 'Rule', 'Basis Amount', 'Calculated Commission', 'Eligibility', 'Settlement', 'Date'];
  const lines = [
    header.join(','),
    ...rows.map((c) => [
      c.commissionCode,
      c.weddingId?.weddingCode || '',
      `"${String(c.ruleSnapshot?.name || '').replace(/"/g, '""')}"`,
      c.basisAmount,
      c.calculatedAmount,
      c.eligibilityStatus,
      c.settlementStatus,
      c.createdAt ? new Date(c.createdAt).toISOString() : '',
    ].join(',')),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="organizer-commissions.csv"');
  res.send(lines.join('\n'));
});

export const getCommissionDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerCommissionDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const getSettlementBalance = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerSettlementBalance(req.organizer.id);
  res.json({ success: true, data });
});

export const listSettlements = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerSettlementRequests(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const getSettlementDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerSettlementDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const createSettlement = asyncHandler(async (req, res) => {
  const data = await organizerService.createOrganizerSettlementRequest(req.organizer.id, req.body, req);
  res.status(201).json({ success: true, data });
});

export const cancelSettlement = asyncHandler(async (req, res) => {
  const data = await organizerService.cancelOrganizerSettlementRequest(req.organizer.id, req.params.id, req);
  res.json({ success: true, data });
});

export const listPayments = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerPaymentHistory(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const getPaymentDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerPaymentDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerNotifications(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const data = await organizerService.markAllOrganizerNotificationsRead(req.organizer.id);
  res.json({ success: true, data });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const data = await organizerService.markOrganizerNotificationRead(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const listSupportTickets = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerSupportTickets(req.organizer.id, req.query);
  res.json({ success: true, data });
});

export const createSupportTicket = asyncHandler(async (req, res) => {
  const data = await organizerService.createOrganizerSupportTicket(req.organizer, req.body, req);
  res.status(201).json({ success: true, data });
});

export const getSupportTicketDetail = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerSupportTicketDetail(req.organizer.id, req.params.id);
  res.json({ success: true, data });
});

export const replySupportTicket = asyncHandler(async (req, res) => {
  const data = await organizerService.replyToOrganizerSupportTicket(req.organizer, req.params.id, req.body.note);
  res.json({ success: true, data });
});

export const getSettings = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerSettings(req.organizer.id);
  res.json({ success: true, data });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const data = await organizerService.updateOrganizerSettings(req.organizer.id, req.body, req);
  res.json({ success: true, data });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const data = await organizerService.listOrganizerAuditLogs(req.organizer.id, req.query);
  res.json({ success: true, data });
});
