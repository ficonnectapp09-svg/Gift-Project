import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import { GoldGift, GoldRate } from '../models/index.js';
import { upsertContributorFromContribution } from '../services/contributor.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { p } from '../utils/params.js';

const router = Router();
const GRAMS_PER_SOVEREIGN = 8;

const goldRateSchema = z.object({
  purity: z.enum(['22k', '24k', '18k']),
  ratePerGram: z.coerce.number().positive(),
  source: z.string().trim().min(2).max(160),
  currency: z.string().trim().default('INR'),
});

const goldGiftCreateSchema = z.object({
  weddingId: z.string().min(1),
  familySide: z.enum(['bride', 'groom', 'host']),
  donorName: z.string().trim().min(2).max(120),
  donorPhone: z.string().trim().max(20).optional(),
  giftMode: z.enum(['physical', 'monetary']),
  itemName: z.string().trim().min(2).max(120),
  purity: z.enum(['22k', '24k', '18k']).default('22k'),
  targetWeightGrams: z.coerce.number().nonnegative().optional(),
  contributionAmount: z.coerce.number().nonnegative().optional(),
  applicableCharges: z.coerce.number().nonnegative().default(0),
  notes: z.string().trim().max(400).optional(),
});

// Active verified gold rates (1 sovereign = 8 grams)
router.get(
  '/rates',
  authenticate,
  asyncHandler(async (_req: Request, res: Response) => {
    const rates = await GoldRate.find({ isActive: true }).sort({ purity: 1, effectiveAt: -1 }).lean();
    res.json({ success: true, data: rates, gramsPerSovereign: GRAMS_PER_SOVEREIGN });
  })
);

router.post(
  '/rates',
  authenticate,
  requirePermission('gold_gifts:update'),
  validateSchema(goldRateSchema),
  asyncHandler(async (req: Request, res: Response) => {
    await GoldRate.updateMany({ purity: req.body.purity, isActive: true }, { $set: { isActive: false } });
    const ratePerGram = Number(req.body.ratePerGram);
    const created = await GoldRate.create({
      purity: req.body.purity,
      ratePerGram,
      ratePerSovereign: Number((ratePerGram * GRAMS_PER_SOVEREIGN).toFixed(2)),
      currency: req.body.currency,
      source: req.body.source,
      effectiveAt: new Date(),
      isActive: true,
      updatedBy: req.user!.id,
    });
    res.status(201).json({ success: true, data: created });
  })
);

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const filter: Record<string, unknown> = {};
    if (req.query.weddingId) filter.weddingId = req.query.weddingId;
    if (req.query.familySide) filter.familySide = req.query.familySide;
    const items = await GoldGift.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.post(
  '/',
  authenticate,
  validateSchema(goldGiftCreateSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    const activeRate = await GoldRate.findOne({ purity: body.purity, isActive: true }).sort({ effectiveAt: -1 }).lean();

    let estimatedWeightGrams: number | undefined;
    if (body.giftMode === 'monetary' && body.contributionAmount && activeRate) {
      const netAmount = Math.max(0, Number(body.contributionAmount) - Number(body.applicableCharges || 0));
      estimatedWeightGrams = Number((netAmount / activeRate.ratePerGram).toFixed(3));
    }

    const contributor = await upsertContributorFromContribution({
      weddingId: body.weddingId,
      familySide: body.familySide,
      fullName: body.donorName,
      phone: body.donorPhone,
      contributionType: 'gold_gift',
      amount: Number(body.contributionAmount || 0),
    });

    const created = await GoldGift.create({
      ...body,
      giftCode: `GLD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      contributorId: contributor._id,
      ratePerGramUsed: activeRate?.ratePerGram,
      rateSource: activeRate?.source,
      rateTimestamp: activeRate?.effectiveAt,
      estimatedWeightGrams,
      status: body.giftMode === 'physical' ? 'delivered' : 'pledged',
      recordedBy: req.user!.id,
    });

    res.status(201).json({ success: true, data: created });
  })
);

router.patch(
  '/:id/fulfillment',
  authenticate,
  requirePermission('gold_gifts:update'),
  asyncHandler(async (req: Request, res: Response) => {
    const { actualPurchasedWeightGrams, applicableCharges, purchaseInvoiceUrl, status } = req.body;
    const updated = await GoldGift.findByIdAndUpdate(
      p(req.params.id),
      {
        $set: {
          ...(actualPurchasedWeightGrams !== undefined ? { actualPurchasedWeightGrams: Number(actualPurchasedWeightGrams) } : {}),
          ...(applicableCharges !== undefined ? { applicableCharges: Number(applicableCharges) } : {}),
          ...(purchaseInvoiceUrl ? { purchaseInvoiceUrl } : {}),
          ...(status ? { status } : {}),
        },
      },
      { new: true }
    ).lean();
    if (!updated) {
      throw new AppError(404, 'Gold gift record not found', 'GOLD_GIFT_NOT_FOUND');
    }
    res.json({ success: true, data: updated });
  })
);

export default router;
