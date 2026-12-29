import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as organizersService from '../services/organizers.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import { approveOrganizerSchema, createOrganizerSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('organizers:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await organizersService.listOrganizers(req.query);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/',
  requirePermission('organizers:create'),
  validateSchema(createOrganizerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const organizer = await organizersService.createOrganizer(req.body, req);
    res.status(201).json({ success: true, data: organizer });
  })
);

router.get(
  '/:id',
  requirePermission('organizers:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const details = await organizersService.getOrganizerDetails(p(req.params.id));
    res.json({ success: true, data: details });
  })
);

router.put(
  '/:id',
  requirePermission('organizers:update'),
  validateSchema(createOrganizerSchema.partial()),
  asyncHandler(async (req: Request, res: Response) => {
    const organizer = await organizersService.updateOrganizer(p(req.params.id), req.body, req);
    res.json({ success: true, data: organizer });
  })
);

router.patch(
  '/:id/approval',
  requirePermission('organizers:approve'),
  validateSchema(approveOrganizerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const organizer = await organizersService.approveOrganizer(p(req.params.id), req.body, req);
    res.json({ success: true, data: organizer });
  })
);

router.post(
  '/weddings/:weddingId/evaluate-commission',
  requirePermission('organizers:commission'),
  asyncHandler(async (req: Request, res: Response) => {
    const commission = await organizersService.evaluateOrganizerCommissionForWedding(p(req.params.weddingId), req);
    res.json({ success: true, data: commission });
  })
);

export default router;
