import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import * as execService from '../services/collectionExecutives.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('collection_executives:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await execService.listCollectionExecutives(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/',
  requirePermission('collection_executives:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const exec = await execService.createCollectionExecutive(req.body, req);
    res.status(201).json({ success: true, data: exec });
  })
);

router.put(
  '/:id',
  requirePermission('collection_executives:update'),
  asyncHandler(async (req: Request, res: Response) => {
    const exec = await execService.updateCollectionExecutive(p(req.params.id), req.body, req);
    res.json({ success: true, data: exec });
  })
);

router.get(
  '/assignments',
  requirePermission('collection_executives:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await execService.listAssignments(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/assignments',
  requirePermission('collection_executives:assign'),
  asyncHandler(async (req: Request, res: Response) => {
    const assignment = await execService.assignExecutiveToWedding(req.body, req);
    res.status(201).json({ success: true, data: assignment });
  })
);

router.patch(
  '/assignments/:assignmentId/acknowledge',
  requirePermission('collection_executives:acknowledge'),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await execService.acknowledgeAssignmentCash(p(req.params.assignmentId), req.body, req);
    res.json({ success: true, data: updated });
  })
);

router.get(
  '/:id/daily-report',
  requirePermission('collection_executives:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const report = await execService.getExecutiveActivityAndDailyReport(
      p(req.params.id),
      req.query.date as string | undefined
    );
    res.json({ success: true, data: report });
  })
);

export default router;
