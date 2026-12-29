import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { memoryCsvUpload } from '../middleware/upload.js';
import { validateSchema } from '../middleware/validate.js';
import { EventReferral, Guest, Invitation } from '../models/index.js';
import * as invitationsService from '../services/invitations.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import { createInvitationSchema, reviewInvitationDesignSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('invitations:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await invitationsService.listInvitations(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/',
  requirePermission('invitations:create'),
  validateSchema(createInvitationSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const inv = await invitationsService.createInvitation(req.body, req);
    res.status(201).json({ success: true, data: inv });
  })
);

router.patch(
  '/:id/design-approval',
  requirePermission('invitations:approve'),
  validateSchema(reviewInvitationDesignSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const inv = await invitationsService.approveInvitationDesign(p(req.params.id), req.body, req);
    res.json({ success: true, data: inv });
  })
);

router.get(
  '/orders',
  requirePermission('invitations:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const orders = await invitationsService.listPrintOrders(req.query);
    res.json({ success: true, data: orders });
  })
);

router.post(
  '/:id/orders',
  requirePermission('invitations:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const order = await invitationsService.createPrintOrder(p(req.params.id), req.body, req);
    res.status(201).json({ success: true, data: order });
  })
);

router.post(
  '/:id/bulk-addresses',
  requirePermission('invitations:create'),
  memoryCsvUpload.single('file'),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file?.buffer) {
      throw new AppError(400, 'CSV file is required under field "file"', 'MISSING_FILE');
    }
    const defaultSide = req.body?.familySide === 'groom' ? 'groom' : 'bride';
    const result = await invitationsService.uploadBulkAddressesCsv(
      p(req.params.id),
      req.file.buffer,
      defaultSide,
      req
    );
    res.status(201).json({ success: true, data: result });
  })
);

router.get(
  '/dispatches',
  requirePermission('invitations:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const dispatches = await invitationsService.listDispatches(req.query);
    res.json({ success: true, data: dispatches });
  })
);

router.post(
  '/:id/dispatch',
  requirePermission('invitations:dispatch'),
  asyncHandler(async (req: Request, res: Response) => {
    const dispatch = await invitationsService.dispatchInvitation(p(req.params.id), req.body, req);
    res.status(201).json({ success: true, data: dispatch });
  })
);

router.patch(
  '/dispatches/:dispatchId/status',
  requirePermission('invitations:update'),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await invitationsService.updateDispatchDeliveryStatus(
      p(req.params.dispatchId),
      req.body,
      req
    );
    res.json({ success: true, data: updated });
  })
);

router.post(
  '/reminders/process',
  requirePermission('invitations:dispatch'),
  asyncHandler(async (req: Request, res: Response) => {
    const refDate = req.body?.referenceDate ? new Date(String(req.body.referenceDate)) : undefined;
    const processed = await invitationsService.processScheduledWeddingReminders(refDate, req);
    res.json({ success: true, data: processed });
  })
);

router.get(
  '/referrals-analytics',
  requirePermission('invitations:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const [referrals, invitations, mappedGuests] = await Promise.all([
      EventReferral.find()
        .populate('weddingId', 'weddingCode eventName brideName groomName honoreeName')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Invitation.countDocuments({ status: 'active' }),
      Guest.countDocuments({ userId: { $exists: true }, isArchived: false }),
    ]);
    res.json({
      success: true,
      data: {
        activeInvitations: invitations,
        totalReferrals: referrals.length,
        totalClicks: referrals.reduce((s, r) => s + (r.clickCount || 0), 0),
        totalRegisteredGuests: mappedGuests,
        referrals,
      },
    });
  })
);

export default router;
