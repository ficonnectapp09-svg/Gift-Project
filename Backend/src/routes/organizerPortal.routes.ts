import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { authenticate, requireOrganizerPortal } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { secureUpload } from '../middleware/upload.js';
import { validateSchema } from '../middleware/validate.js';
import { EventReferral, Guest, Invitation, Wedding } from '../models/index.js';
import { approveOrUpdateWeddingStatus } from '../services/weddings.service.js';
import * as organizerPortalService from '../services/organizerPortal.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { p } from '../utils/params.js';
import { changePasswordSchema } from '../validators/domain.validator.js';

const router = Router();

const organizerLoginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or mobile number is required'),
  password: z.string().min(6, 'Password is required'),
});

const organizerRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(10, 'Valid mobile number is required').max(20),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  companyName: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  newPassword: z.string().min(10, 'Password must be at least 10 characters'),
});

const createReferralSchema = z.object({
  referredContactName: z.string().trim().min(2).max(120),
  referredPhone: z.string().trim().min(7).max(20),
  referredEmail: z.string().trim().email().optional().or(z.literal('')),
  familySide: z.enum(['bride', 'groom']).optional(),
  notes: z.string().trim().max(500).optional(),
});

const followUpNoteSchema = z.object({
  note: z.string().trim().min(2).max(500),
});

const settlementCreateSchema = z.object({
  requestedAmount: z.coerce.number().positive('Requested amount must be positive'),
  remarks: z.string().trim().max(400).optional(),
});

const supportCreateSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(2000),
  category: z.enum(['wedding', 'moi_transaction', 'settlement', 'refund', 'moi_card', 'gift', 'travel', 'invitation', 'technical', 'other']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  weddingId: z.string().optional(),
});

const supportReplySchema = z.object({
  note: z.string().trim().min(2).max(1000),
});

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const isProd = getEnv().NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// --- Public Auth Endpoints ---
router.post(
  '/auth/login',
  authRateLimiter,
  validateSchema(organizerLoginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await organizerPortalService.loginOrganizer(req.body.identifier, req.body.password, req);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/auth/demo-login',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const result = await organizerPortalService.loginDemoOrganizer(req);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/auth/register',
  authRateLimiter,
  validateSchema(organizerRegisterSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await organizerPortalService.registerOrganizer(req.body, req);
    res.status(201).json({ success: true, data: result });
  })
);

router.post(
  '/auth/refresh',
  asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = (req.body?.refreshToken as string | undefined) || (req.cookies?.refreshToken as string | undefined);
    if (!refreshToken) {
      throw new AppError(401, 'Refresh token missing', 'AUTH_MISSING_REFRESH');
    }
    const result = await organizerPortalService.refreshOrganizerTokens(refreshToken);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/auth/forgot-password',
  authRateLimiter,
  validateSchema(forgotPasswordSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await organizerPortalService.requestPasswordReset(req.body.email, req);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/auth/reset-password',
  authRateLimiter,
  validateSchema(resetPasswordSchema),
  asyncHandler(async (req: Request, res: Response) => {
    await organizerPortalService.resetPasswordWithToken(req.body.token, req.body.newPassword, req);
    res.json({ success: true, message: 'Password reset successful. You can now sign in.' });
  })
);

router.get(
  '/referral-code/validate/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.validateReferralCode(p(req.params.code));
    res.json({ success: true, data });
  })
);

// --- Authenticated Organizer Portal Endpoints ---
router.use(authenticate, requireOrganizerPortal);

router.post(
  '/auth/logout',
  asyncHandler(async (req: Request, res: Response) => {
    await organizerPortalService.logoutOrganizer(req.user!.id, req, Boolean(req.body?.allDevices));
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  })
);

router.get(
  '/auth/me',
  asyncHandler(async (req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        user: req.user,
        organizer: req.organizer,
      },
    });
  })
);

router.patch(
  '/auth/me/password',
  validateSchema(changePasswordSchema),
  asyncHandler(async (req: Request, res: Response) => {
    await organizerPortalService.changeOrganizerPassword(req.user!.id, req.body.currentPassword, req.body.newPassword, req);
    res.json({ success: true, message: 'Password updated successfully' });
  })
);

// Dashboard
router.get(
  '/dashboard',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerDashboard(req.organizer!.id, req.user!.id, req.query);
    res.json({ success: true, data });
  })
);

// Profile
router.get(
  '/profile',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerProfile(req.organizer!.id, req.user!.id);
    res.json({ success: true, data });
  })
);

router.put(
  '/profile',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.updateOrganizerProfile(req.organizer!.id, req.user!.id, req.body, req);
    res.json({ success: true, data });
  })
);

router.post(
  '/profile/photo',
  secureUpload.single('photo'),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError(400, 'Photo file is required', 'MISSING_FILE');
    }
    const photoUrl = `/uploads/${req.file.filename}`;
    const data = await organizerPortalService.updateOrganizerPhoto(req.organizer!.id, req.user!.id, photoUrl, req);
    res.json({ success: true, data });
  })
);

// Referral Code
router.get(
  '/referral-code',
  asyncHandler(async (req: Request, res: Response) => {
    const origin = req.get('origin') || undefined;
    const data = await organizerPortalService.getReferralCodeOverview(req.organizer!.id, origin);
    res.json({ success: true, data });
  })
);

// Family Referrals
router.get(
  '/referrals/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const origin = req.get('origin') || undefined;
    const data = await organizerPortalService.getReferralCodeOverview(req.organizer!.id, origin);
    res.json({ success: true, data });
  })
);

router.get(
  '/referrals',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerReferrals(req.organizer!.id, req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/referrals',
  validateSchema(createReferralSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.createOrganizerReferral(
      req.organizer!.id,
      req.organizer!.referralCode,
      req.body,
      req
    );
    res.status(201).json({ success: true, data });
  })
);

router.get(
  '/referrals/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerReferralDetail(req.organizer!.id, p(req.params.id));
    res.json({ success: true, data });
  })
);

router.patch(
  '/referrals/:id/notes',
  validateSchema(followUpNoteSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.addReferralFollowUpNote(req.organizer!.id, p(req.params.id), req.body.note, req);
    res.json({ success: true, data });
  })
);

// Weddings
router.get(
  '/weddings',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerWeddings(req.organizer!.id, req.query);
    res.json({ success: true, data });
  })
);

router.get(
  '/weddings/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerWeddingDetail(req.organizer!.id, p(req.params.id));
    res.json({ success: true, data });
  })
);

router.post(
  '/users/lookup',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.lookupVerifiedUserByPhoneForOrganizer(String(req.body?.phone || ''));
    res.json({ success: true, data });
  })
);

router.post(
  '/weddings',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.createOrganizerEventWithFamilies(req.organizer!.id, req.body || {}, req);
    res.status(201).json({ success: true, data });
  })
);

router.get(
  '/reminders',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerReminders(req.organizer!.id);
    res.json({ success: true, data });
  })
);

// Onboarding Tracking
router.get(
  '/onboarding',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerOnboardingTracker(req.organizer!.id);
    res.json({ success: true, data });
  })
);

// Earnings & Commissions
router.get(
  '/earnings',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerEarnings(req.organizer!.id);
    res.json({ success: true, data });
  })
);

router.get(
  '/earnings/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerEarnings(req.organizer!.id);
    res.json({ success: true, data });
  })
);

router.get(
  '/earnings/history',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerCommissions(req.organizer!.id, req.query);
    res.json({ success: true, data });
  })
);

router.get(
  '/commissions/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerEarnings(req.organizer!.id);
    res.json({ success: true, data });
  })
);

router.get(
  '/commissions',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerCommissions(req.organizer!.id, req.query);
    res.json({ success: true, data });
  })
);

router.get(
  '/commissions/export',
  asyncHandler(async (req: Request, res: Response) => {
    const result = await organizerPortalService.listOrganizerCommissions(req.organizer!.id, {
      ...req.query,
      page: 1,
      limit: 500,
    });
    const rows = (result.items as unknown as Array<Record<string, unknown>>) || [];
    const header = ['Commission Code', 'Wedding Code', 'Rule', 'Basis Amount', 'Calculated Commission', 'Eligibility', 'Settlement', 'Date'];
    const lines = [
      header.join(','),
      ...rows.map((c) => {
        const w = c.weddingId as { weddingCode?: string } | undefined;
        const r = c.ruleSnapshot as { name?: string } | undefined;
        return [
          c.commissionCode,
          w?.weddingCode || '',
          `"${(r?.name || '').replace(/"/g, '""')}"`,
          c.basisAmount,
          c.calculatedAmount,
          c.eligibilityStatus,
          c.settlementStatus,
          c.createdAt ? new Date(String(c.createdAt)).toISOString() : '',
        ].join(',');
      }),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="organizer-commissions.csv"');
    res.send(lines.join('\n'));
  })
);

router.get(
  '/commissions/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerCommissionDetail(req.organizer!.id, p(req.params.id));
    res.json({ success: true, data });
  })
);

// Settlements
router.get(
  '/settlements/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerSettlementBalance(req.organizer!.id);
    res.json({ success: true, data });
  })
);

router.get(
  '/settlements/balance',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerSettlementBalance(req.organizer!.id);
    res.json({ success: true, data });
  })
);

router.get(
  '/settlements',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerSettlementRequests(req.organizer!.id, req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/settlements',
  validateSchema(settlementCreateSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.createOrganizerSettlementRequest(
      req.organizer!.id,
      req.user!.id,
      req.body,
      req
    );
    res.status(201).json({ success: true, data });
  })
);

router.patch(
  '/settlements/:id/cancel',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.cancelOrganizerSettlementRequest(
      req.organizer!.id,
      req.user!.id,
      p(req.params.id),
      req
    );
    res.json({ success: true, data });
  })
);

// Payment History
router.get(
  '/payments',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerPaymentHistory(req.organizer!.id, req.query);
    res.json({ success: true, data });
  })
);

router.get(
  '/payments/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerPaymentDetail(req.organizer!.id, p(req.params.id));
    res.json({ success: true, data });
  })
);

// Notifications
router.get(
  '/notifications',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerNotifications(req.user!.id, req.query);
    res.json({ success: true, data });
  })
);

router.patch(
  '/notifications/read-all',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.markAllOrganizerNotificationsRead(req.user!.id);
    res.json({ success: true, data });
  })
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.markOrganizerNotificationRead(req.user!.id, p(req.params.id));
    res.json({ success: true, data });
  })
);

// Support
router.get(
  '/support',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerSupportTickets(req.organizer!.email, req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/support',
  validateSchema(supportCreateSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.createOrganizerSupportTicket(req.organizer!, req.body, req);
    res.status(201).json({ success: true, data });
  })
);

router.get(
  '/support/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerSupportTicketDetail(req.organizer!.email, p(req.params.id));
    res.json({ success: true, data });
  })
);

router.post(
  '/support/:id/reply',
  validateSchema(supportReplySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.replyToOrganizerSupportTicket(
      req.organizer!.email,
      p(req.params.id),
      req.body.note,
      req
    );
    res.json({ success: true, data });
  })
);

// Settings
router.get(
  '/settings',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.getOrganizerSettings(req.user!.id);
    res.json({ success: true, data });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.updateOrganizerSettings(req.user!.id, req.body, req);
    res.json({ success: true, data });
  })
);

// Audit Logs
router.get(
  '/audit-logs',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await organizerPortalService.listOrganizerAuditLogs(req.user!.id, req.query);
    res.json({ success: true, data });
  })
);

// Assigned Events Invitation & Referral Summary
router.get(
  '/invitations-summary',
  asyncHandler(async (req: Request, res: Response) => {
    const weddings = await Wedding.find({ organizerId: req.user!.id, isArchived: false })
      .select('_id weddingCode eventName brideName groomName honoreeName weddingDate status')
      .lean();
    const weddingIds = weddings.map((w) => w._id);
    const [invitations, referrals, guests] = await Promise.all([
      weddingIds.length ? Invitation.find({ weddingId: { $in: weddingIds } }).lean() : [],
      weddingIds.length ? EventReferral.find({ weddingId: { $in: weddingIds } }).lean() : [],
      weddingIds.length ? Guest.find({ weddingId: { $in: weddingIds }, isArchived: false }).lean() : [],
    ]);
    res.json({
      success: true,
      data: {
        weddings,
        totalInvitations: invitations.length,
        totalReferrals: referrals.length,
        totalViews:
          invitations.reduce((s, i) => s + (i.viewCount || 0), 0) +
          referrals.reduce((s, r) => s + (r.clickCount || 0), 0),
        registeredGuests: guests.filter((g) => g.userId).length,
        acceptedGuests: guests.filter((g) => g.rsvpStatus === 'accepted').length,
        referrals,
      },
    });
  })
);

// Assigned Organizer Review / Activation / Completion for Event Owner registrations
router.patch(
  '/weddings/:id/review',
  asyncHandler(async (req: Request, res: Response) => {
    const id = p(req.params.id);
    const wedding = await Wedding.findOne({ _id: id, organizerId: req.user!.id, isArchived: false }).lean();
    if (!wedding) {
      throw new AppError(404, 'Assigned event not found', 'NOT_FOUND');
    }
    const status = String(req.body?.status || '').trim();
    if (!['approved', 'upcoming', 'ongoing', 'completed', 'rejected', 'cancelled'].includes(status)) {
      throw new AppError(400, 'Invalid review status', 'VALIDATION_ERROR');
    }
    const updated = await approveOrUpdateWeddingStatus(id, { status, remarks: req.body?.remarks }, req);
    res.json({ success: true, data: updated });
  })
);

export default router;
