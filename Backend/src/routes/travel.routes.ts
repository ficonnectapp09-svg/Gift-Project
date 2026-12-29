import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as travelService from '../services/travel.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import {
  addContributionSchema,
  createTravelGoalSchema,
  travelBookingStatusSchema,
} from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/partners',
  requirePermission('travel:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await travelService.listTravelPartners(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/partners',
  requirePermission('travel:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const partner = await travelService.createTravelPartner(req.body, req);
    res.status(201).json({ success: true, data: partner });
  })
);

router.get(
  '/packages',
  requirePermission('travel:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await travelService.listTravelPackages(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/packages',
  requirePermission('travel:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const pkg = await travelService.createTravelPackage(req.body, req);
    res.status(201).json({ success: true, data: pkg });
  })
);

router.get(
  '/goals',
  requirePermission('travel:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await travelService.listTravelGoals(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/goals',
  requirePermission('travel:create'),
  validateSchema(createTravelGoalSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const goal = await travelService.createTravelGoal(req.body, req);
    res.status(201).json({ success: true, data: goal });
  })
);

router.get(
  '/contributions',
  requirePermission('travel:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await travelService.listTravelContributions(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/goals/:id/contributions',
  requirePermission('travel:update'),
  validateSchema(addContributionSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await travelService.addTravelContribution(p(req.params.id), req.body, req);
    res.status(201).json({ success: true, data: result });
  })
);

router.patch(
  '/goals/:id/booking',
  requirePermission('travel:book'),
  validateSchema(travelBookingStatusSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await travelService.updateTravelBookingStatus(p(req.params.id), req.body, req);
    res.json({ success: true, data: updated });
  })
);

export default router;
