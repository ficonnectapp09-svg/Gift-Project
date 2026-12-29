import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as guestsService from '../services/guests.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import { createGuestSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('guests:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await guestsService.listGuests(req.query, req);
    res.json({ success: true, data: result });
  })
);

router.get(
  '/export',
  requirePermission('guests:export'),
  asyncHandler(async (req: Request, res: Response) => {
    const csv = await guestsService.exportGuestsCsv(req.query, req);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="guests-export.csv"');
    res.send(csv);
  })
);

router.post(
  '/',
  requirePermission('guests:create'),
  validateSchema(createGuestSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const guest = await guestsService.createGuest(req.body, req);
    res.status(201).json({ success: true, data: guest });
  })
);

router.get(
  '/:id/history',
  requirePermission('guests:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await guestsService.getGuestHistory(p(req.params.id), req);
    res.json({ success: true, data });
  })
);

router.put(
  '/:id',
  requirePermission('guests:update'),
  validateSchema(createGuestSchema.partial()),
  asyncHandler(async (req: Request, res: Response) => {
    const guest = await guestsService.updateGuest(p(req.params.id), req.body, req);
    res.json({ success: true, data: guest });
  })
);

router.delete(
  '/:id',
  requirePermission('guests:delete'),
  asyncHandler(async (req: Request, res: Response) => {
    const guest = await guestsService.archiveGuest(p(req.params.id), req);
    res.json({ success: true, data: guest });
  })
);

export default router;
