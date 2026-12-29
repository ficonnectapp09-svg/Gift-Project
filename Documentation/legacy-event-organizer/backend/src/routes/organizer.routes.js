import { Router } from 'express';
import * as ctrl from '../controllers/organizer.controller.js';
import { authenticateOrganizer } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { secureUpload } from '../middleware/upload.js';
import { validateSchema } from '../middleware/validate.js';
import {
  changePasswordSchema,
  createReferralSchema,
  followUpNoteSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  settlementCreateSchema,
  supportCreateSchema,
  supportReplySchema,
} from '../validators/organizer.validator.js';

const router = Router();

// Public Auth & Referral Validation
router.post('/auth/login', authRateLimiter, validateSchema(loginSchema), ctrl.login);
router.post('/auth/refresh', ctrl.refresh);
router.post('/auth/refresh-token', ctrl.refresh);
router.post('/auth/forgot-password', authRateLimiter, validateSchema(forgotPasswordSchema), ctrl.forgotPassword);
router.post('/auth/reset-password', authRateLimiter, validateSchema(resetPasswordSchema), ctrl.resetPassword);
router.get('/referral-code/validate/:code', ctrl.validateReferralCode);

// Authenticated Organizer Routes
router.use(authenticateOrganizer);

router.post('/auth/logout', ctrl.logout);
router.get('/auth/me', ctrl.me);
router.get('/auth/session', ctrl.me);
router.patch('/auth/me/password', validateSchema(changePasswordSchema), ctrl.changePassword);
router.post('/auth/change-password', validateSchema(changePasswordSchema), ctrl.changePassword);

router.get('/dashboard', ctrl.getDashboard);

router.get('/profile', ctrl.getProfile);
router.put('/profile', ctrl.updateProfile);
router.post('/profile/photo', secureUpload.single('photo'), ctrl.uploadPhoto);

router.get('/referral-code', ctrl.getReferralCode);

router.get('/referrals/summary', ctrl.getReferralCode);
router.get('/referrals', ctrl.listReferrals);
router.post('/referrals', validateSchema(createReferralSchema), ctrl.createReferral);
router.get('/referrals/:id', ctrl.getReferralDetail);
router.patch('/referrals/:id/notes', validateSchema(followUpNoteSchema), ctrl.addReferralNote);

router.get('/families', ctrl.listFamilies);
router.get('/families/:id', ctrl.getFamilyDetail);

router.get('/weddings', ctrl.listWeddings);
router.get('/weddings/:id', ctrl.getWeddingDetail);

router.get('/onboarding', ctrl.getOnboarding);

router.get('/earnings', ctrl.getEarnings);
router.get('/earnings/summary', ctrl.getEarnings);
router.get('/earnings/history', ctrl.listCommissions);

router.get('/commissions/summary', ctrl.getEarnings);
router.get('/commissions', ctrl.listCommissions);
router.get('/commissions/export', ctrl.exportCommissions);
router.get('/commissions/:id', ctrl.getCommissionDetail);

router.get('/settlements/balance', ctrl.getSettlementBalance);
router.get('/settlements/summary', ctrl.getSettlementBalance);
router.get('/settlements', ctrl.listSettlements);
router.post('/settlements', validateSchema(settlementCreateSchema), ctrl.createSettlement);
router.get('/settlements/:id', ctrl.getSettlementDetail);
router.patch('/settlements/:id/cancel', ctrl.cancelSettlement);

router.get('/payments', ctrl.listPayments);
router.get('/payments/:id', ctrl.getPaymentDetail);

router.get('/notifications', ctrl.listNotifications);
router.patch('/notifications/read-all', ctrl.markAllNotificationsRead);
router.patch('/notifications/:id/read', ctrl.markNotificationRead);

router.get('/support', ctrl.listSupportTickets);
router.post('/support', validateSchema(supportCreateSchema), ctrl.createSupportTicket);
router.get('/support/:id', ctrl.getSupportTicketDetail);
router.post('/support/:id/reply', validateSchema(supportReplySchema), ctrl.replySupportTicket);
router.get('/support/tickets', ctrl.listSupportTickets);
router.post('/support/tickets', validateSchema(supportCreateSchema), ctrl.createSupportTicket);
router.get('/support/tickets/:id', ctrl.getSupportTicketDetail);
router.post('/support/tickets/:id/replies', validateSchema(supportReplySchema), ctrl.replySupportTicket);

router.get('/settings', ctrl.getSettings);
router.put('/settings', ctrl.updateSettings);
router.get('/settings/preferences', ctrl.getSettings);
router.put('/settings/preferences', ctrl.updateSettings);

router.get('/audit-logs', ctrl.listAuditLogs);

export default router;
