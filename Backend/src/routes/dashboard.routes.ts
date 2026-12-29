import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { getDashboardSummary } from '../services/dashboard.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/summary',
  requirePermission('dashboard:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await getDashboardSummary({
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      status: req.query.status as string | undefined,
    });
    res.json({ success: true, data });
  })
);

export default router;
