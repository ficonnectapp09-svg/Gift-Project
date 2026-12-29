import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { EventReferral, Wedding } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { p } from '../utils/params.js';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const filter: Record<string, unknown> = {};
    if (req.query.weddingId) filter.weddingId = req.query.weddingId;
    if (req.query.familySide) filter.familySide = req.query.familySide;
    const items = await EventReferral.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const weddingId = req.body.weddingId || req.familyContext?.weddingId;
    const familySide = req.body.familySide || req.familyContext?.familySide || 'host';
    if (!weddingId) {
      throw new AppError(400, 'weddingId is required', 'WEDDING_ID_REQUIRED');
    }

    const existing = await EventReferral.findOne({ weddingId, familySide, status: 'active' }).lean();
    if (existing) {
      res.json({ success: true, data: existing });
      return;
    }

    const wedding = await Wedding.findById(weddingId).lean();
    const code = `REF-${(wedding?.weddingCode || 'EVT').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const targetUrl = `/greet/${code}`;
    const deepLinkUrl = `marriagemoi://greet/${code}`;

    const created = await EventReferral.create({
      referralCode: code,
      weddingId,
      familySide,
      familyId: req.familyContext?.familyId,
      createdByUserId: req.user!.id,
      targetUrl,
      deepLinkUrl,
      status: 'active',
    });

    res.status(201).json({ success: true, data: created });
  })
);

router.post(
  '/:code/track',
  asyncHandler(async (req: Request, res: Response) => {
    const code = p(req.params.code).toUpperCase();
    const channel = (req.body.channel as string) || 'copyLink';
    const validChannels = new Set(['whatsapp', 'sms', 'copyLink', 'qrScan']);
    const incField = validChannels.has(channel) ? `channelStats.${channel}` : 'channelStats.copyLink';

    const updated = await EventReferral.findOneAndUpdate(
      { referralCode: code },
      { $inc: { clickCount: 1, [incField]: 1 } },
      { new: true }
    ).lean();

    if (!updated) {
      throw new AppError(404, 'Referral code not found', 'REFERRAL_NOT_FOUND');
    }
    res.json({ success: true, data: updated });
  })
);

export default router;
