import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as moiTxService from '../services/moiTransactions.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import { createMoiTransactionSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/',
  requirePermission('moi_transactions:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await moiTxService.listMoiTransactions(req.query, req);
    res.json({ success: true, data: result });
  })
);

router.get(
  '/export',
  requirePermission('moi_transactions:export'),
  asyncHandler(async (req: Request, res: Response) => {
    const csv = await moiTxService.exportMoiTransactionsCsv(req.query, req);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="moi-transactions.csv"');
    res.send(csv);
  })
);

router.post(
  '/',
  requirePermission('moi_transactions:create'),
  validateSchema(createMoiTransactionSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const tx = await moiTxService.createMoiTransaction(req.body, req);
    res.status(201).json({ success: true, data: tx });
  })
);

router.patch(
  '/:id',
  requirePermission('moi_transactions:reconcile'),
  asyncHandler(async (req: Request, res: Response) => {
    const tx = await moiTxService.updateMoiTransactionSafely(p(req.params.id), req.body, req);
    res.json({ success: true, data: tx });
  })
);

export default router;
