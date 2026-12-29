import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as weddingsService from '../services/weddings.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import {
  createWeddingSchema,
  updateWeddingSchema,
  weddingApprovalSchema,
} from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('weddings:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await weddingsService.listWeddings(req.query);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/',
  requirePermission('weddings:create'),
  validateSchema(createWeddingSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingsService.createWedding(req.body, req);
    res.status(201).json({ success: true, data: wedding });
  })
);

router.get(
  '/:id/workspace',
  requirePermission('weddings:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const tab = String(req.query.tab || 'overview');
    const data = await weddingsService.getWeddingWorkspace(p(req.params.id), tab);
    res.json({ success: true, data });
  })
);

router.put(
  '/:id',
  requirePermission('weddings:update'),
  validateSchema(updateWeddingSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingsService.updateWedding(p(req.params.id), req.body, req);
    res.json({ success: true, data: wedding });
  })
);

router.patch(
  '/:id/approval',
  requirePermission('weddings:approve'),
  validateSchema(weddingApprovalSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingsService.approveOrUpdateWeddingStatus(p(req.params.id), req.body, req);
    res.json({ success: true, data: wedding });
  })
);

router.delete(
  '/:id',
  requirePermission('weddings:delete'),
  asyncHandler(async (req: Request, res: Response) => {
    const wedding = await weddingsService.archiveWedding(p(req.params.id), req);
    res.json({ success: true, data: wedding });
  })
);

export default router;
