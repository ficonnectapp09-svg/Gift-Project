import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as financeService from '../services/finance.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import { AppError } from '../utils/AppError.js';
import {
  createCommissionRuleSchema,
  createPlatformFeeRuleSchema,
  createRefundRequestSchema,
  createSettlementRequestSchema,
} from '../validators/domain.validator.js';

const router = Router();

// Payment Gateway Webhook Endpoint (Authenticated by provider HMAC cryptographic signature, not JWT)
router.post(
  '/webhooks/:provider',
  asyncHandler(async (req: Request, res: Response) => {
    const provider = req.params.provider;
    if (provider !== 'razorpay' && provider !== 'stripe') {
      throw new AppError(400, 'Unsupported payment provider', 'INVALID_PROVIDER');
    }
    const signature =
      provider === 'razorpay'
        ? req.get('x-razorpay-signature') || ''
        : req.get('stripe-signature') || '';
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    const result = await financeService.handleVerifiedPaymentWebhook(provider, rawBody, signature, req.body);
    res.json({ success: true, data: result });
  })
);

router.use(authenticate, requireAdminPortal);

router.get(
  '/overview',
  requirePermission('finance:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const overview = await financeService.getFinanceOverview();
    res.json({ success: true, data: overview });
  })
);

router.get(
  '/commission-rules',
  requirePermission('finance:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const rules = await financeService.listCommissionRules();
    res.json({ success: true, data: rules });
  })
);

router.post(
  '/commission-rules',
  requirePermission('finance:configure'),
  validateSchema(createCommissionRuleSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const rule = await financeService.createCommissionRule(req.body, req);
    res.status(201).json({ success: true, data: rule });
  })
);

router.get(
  '/platform-fee-rules',
  requirePermission('finance:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const rules = await financeService.listPlatformFeeRules();
    res.json({ success: true, data: rules });
  })
);

router.post(
  '/platform-fee-rules',
  requirePermission('finance:configure'),
  validateSchema(createPlatformFeeRuleSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const rule = await financeService.createPlatformFeeRule(req.body, req);
    res.status(201).json({ success: true, data: rule });
  })
);

router.get(
  '/settlement-requests',
  requirePermission('finance:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await financeService.listSettlementRequests(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/settlement-requests',
  requirePermission('finance:settle'),
  validateSchema(createSettlementRequestSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const created = await financeService.createSettlementRequest(req.body, req);
    res.status(201).json({ success: true, data: created });
  })
);

router.patch(
  '/settlement-requests/:id/review',
  requirePermission('finance:settle'),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await financeService.reviewSettlementRequest(p(req.params.id), req.body, req);
    res.json({ success: true, data: result });
  })
);

router.get(
  '/settlement-records',
  requirePermission('finance:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await financeService.listSettlementRecords(req.query);
    res.json({ success: true, data });
  })
);

router.patch(
  '/settlement-records/:id/bank-payout',
  requirePermission('finance:settle'),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await financeService.confirmBankPayout(p(req.params.id), req.body, req);
    res.json({ success: true, data: updated });
  })
);

router.get(
  '/refunds',
  requirePermission('finance:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await financeService.listRefundRequests(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/refunds',
  requirePermission('finance:refund'),
  validateSchema(createRefundRequestSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const created = await financeService.createRefundRequest(req.body, req);
    res.status(201).json({ success: true, data: created });
  })
);

router.patch(
  '/refunds/:id/process',
  requirePermission('finance:refund'),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await financeService.processRefundRequest(p(req.params.id), req.body, req);
    res.json({ success: true, data: updated });
  })
);

router.get(
  '/reconciliations',
  requirePermission('finance:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await financeService.listReconciliationRecords(req.query);
    res.json({ success: true, data });
  })
);

router.post(
  '/reconciliations',
  requirePermission('finance:reconcile'),
  asyncHandler(async (req: Request, res: Response) => {
    const rec = await financeService.runReconciliation(req.body, req);
    res.status(201).json({ success: true, data: rec });
  })
);

router.get(
  '/ledger',
  requirePermission('finance:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await financeService.listLedgerEntries(req.query);
    res.json({ success: true, data });
  })
);

export default router;
