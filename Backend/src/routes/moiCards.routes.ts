import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as moiCardsService from '../services/moiCards.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import {
  createMoiCardBatchSchema,
  scanMoiCardSchema,
  updateMoiCardStatusSchema,
} from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('moi_cards:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiCardsService.listMoiCards(req.query, req);
    res.json({ success: true, data: result });
  })
);

router.get(
  '/batches',
  requirePermission('moi_cards:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiCardsService.listMoiCardBatches(req.query, req);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/batches',
  requirePermission('moi_cards:create', 'moi_cards:issue'),
  validateSchema(createMoiCardBatchSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiCardsService.createMoiCardBatch(req.body, req);
    res.status(201).json({ success: true, data: result });
  })
);

router.get(
  '/batches/:id/print-sheet',
  requirePermission('moi_cards:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const sheet = await moiCardsService.getBatchPrintSheet(p(req.params.id));
    res.json({ success: true, data: sheet });
  })
);

router.get(
  '/scans',
  requirePermission('moi_cards:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiCardsService.listCardScans(req.query);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/scan',
  requirePermission('moi_cards:scan'),
  validateSchema(scanMoiCardSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiCardsService.verifyAndLogQrScan(req.body, req);
    res.json({ success: true, data: result });
  })
);

router.patch(
  '/:id/status',
  requirePermission('moi_cards:update'),
  validateSchema(updateMoiCardStatusSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const card = await moiCardsService.updateMoiCardStatus(p(req.params.id), req.body, req);
    res.json({ success: true, data: card });
  })
);

router.post(
  '/:id/replace',
  requirePermission('moi_cards:update', 'moi_cards:issue'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiCardsService.replaceLostMoiCard(p(req.params.id), req.body?.reason, req);
    res.status(201).json({ success: true, data: result });
  })
);

export default router;
