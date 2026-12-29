import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import { authenticate, requireCollectorPortal } from '../middleware/auth.js';
import {
  CollectionExecutive,
  CollectionQr,
  Contributor,
  Guest,
  MoiCard,
  MoiCardScan,
  MoiTransaction,
  Wedding,
} from '../models/index.js';
import { getOrCreateActiveCollectionQr } from '../services/collectionQr.service.js';
import { upsertContributorFromContribution } from '../services/contributor.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { verifyQrPayloadString } from '../utils/cryptoTokens.js';

const router = Router();
router.use(authenticate, requireCollectorPortal);

router.get(
  '/dashboard',
  asyncHandler(async (req: Request, res: Response) => {
    const { executiveId, weddingId, familySide } = req.collectorContext!;
    const [wedding, txs] = await Promise.all([
      Wedding.findById(weddingId).lean(),
      MoiTransaction.find({ weddingId, familySide, collectionExecutiveId: executiveId })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayCollection = txs
      .filter((t) => new Date(t.createdAt) >= todayStart)
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const overallCollection = txs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const cashCollection = txs
      .filter((t) => t.category === 'cash' || t.paymentMethod === 'cash_moi')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const digitalCollection = overallCollection - cashCollection;

    res.json({
      success: true,
      data: {
        assignedWedding: wedding || {},
        stats: {
          todayCollection,
          overallCollection,
          cashCollection,
          digitalCollection,
          successfulTransactions: txs.filter((t) => t.transactionStatus === 'completed').length,
          pendingTransactions: txs.filter((t) => t.transactionStatus === 'pending').length,
        },
        recentCollections: txs.slice(0, 10).map((t) => ({
          id: String(t._id),
          guestName: t.contributorName,
          cardCode: t.cardCode,
          amount: t.amount,
          paymentMethod: t.paymentMethod,
          status: t.transactionStatus,
          createdAt: t.createdAt,
        })),
      },
    });
  })
);

router.get(
  '/wedding',
  asyncHandler(async (req: Request, res: Response) => {
    const wedding = await Wedding.findById(req.collectorContext!.weddingId).lean();
    res.json({ success: true, data: wedding });
  })
);

router.get(
  '/profile',
  asyncHandler(async (req: Request, res: Response) => {
    const exec = await CollectionExecutive.findById(req.collectorContext!.executiveId).lean();
    res.json({ success: true, data: exec });
  })
);

router.post(
  '/moi-cards/scan',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, executiveId } = req.collectorContext!;
    const rawToken = String(req.body.qrToken || '').trim();
    if (!rawToken) {
      throw new AppError(400, 'QR token is required', 'QR_TOKEN_MISSING');
    }

    let lookupTokenId = rawToken;
    const verified = verifyQrPayloadString(rawToken);
    if (verified.valid && verified.payload) {
      lookupTokenId = verified.payload.tokenId;
    }

    const card = await MoiCard.findOne({
      $or: [{ qrTokenId: lookupTokenId }, { cardId: rawToken }, { serialNumber: rawToken }],
    }).lean();

    if (!card) {
      throw new AppError(404, 'Unknown or invalid Moi QR card', 'QR_CARD_NOT_FOUND');
    }
    if (String(card.weddingId) !== weddingId) {
      throw new AppError(403, 'This Moi card belongs to a different wedding', 'QR_WRONG_WEDDING');
    }
    if (card.familySide !== familySide) {
      throw new AppError(
        403,
        `Access denied: This is a ${card.familySide}-side Moi card`,
        'QR_WRONG_FAMILY_SIDE'
      );
    }
    if (card.status === 'inactive' || card.status === 'lost' || card.status === 'replaced') {
      throw new AppError(403, `Moi card is ${card.status} and cannot be used`, 'QR_CARD_BLOCKED');
    }

    const guest = card.assignedGuestId ? await Guest.findById(card.assignedGuestId).lean() : null;

    await MoiCardScan.create({
      moiCardId: card._id,
      weddingId,
      familySide,
      scannedBy: req.user!.id,
      executiveId,
      scanResult: 'valid',
      scannedAt: new Date(),
    }).catch(() => undefined);

    res.json({
      success: true,
      data: {
        cardId: String(card._id),
        cardCode: card.cardId,
        serialNumber: card.serialNumber,
        qrToken: card.qrTokenId,
        familySide: card.familySide,
        guestId: guest ? String(guest._id) : undefined,
        guestName: guest?.fullName || 'Walk-in / Unassigned Guest',
      },
    });
  })
);

router.get(
  '/moi-transactions',
  asyncHandler(async (req: Request, res: Response) => {
    const { executiveId, weddingId, familySide } = req.collectorContext!;
    const filter: Record<string, unknown> = {
      weddingId,
      familySide,
      collectionExecutiveId: executiveId,
    };
    if (req.query.paymentMethod && req.query.paymentMethod !== 'all') {
      if (req.query.paymentMethod === 'cash') filter.category = 'cash';
      else if (req.query.paymentMethod === 'upi') filter.paymentMethod = 'digital_upi';
    }
    const txs = await MoiTransaction.find(filter).sort({ createdAt: -1 }).lean();
    res.json({
      success: true,
      data: txs.map((t) => ({
        ...t,
        id: String(t._id),
        guestName: t.contributorName,
        status: t.transactionStatus,
      })),
    });
  })
);

router.post(
  '/moi-transactions',
  asyncHandler(async (req: Request, res: Response) => {
    const { executiveId, fullName, weddingId, familySide } = req.collectorContext!;
    const amount = Number(req.body.amount);
    if (!amount || Number.isNaN(amount) || amount <= 0) {
      throw new AppError(400, 'Collection amount must be greater than zero', 'VALIDATION_ERROR');
    }

    const idempotencyKey = String(req.headers['x-idempotency-key'] || '').trim();
    if (idempotencyKey) {
      const existing = await MoiTransaction.findOne({ providerReference: idempotencyKey }).lean();
      if (existing) {
        return res.json({
          success: true,
          data: {
            ...existing,
            id: String(existing._id),
            guestName: existing.contributorName,
            collectorName: fullName,
            status: existing.transactionStatus,
          },
        });
      }
    }

    const guest = req.body.guestId ? await Guest.findById(req.body.guestId).lean() : null;
    const card = req.body.cardId ? await MoiCard.findById(req.body.cardId).lean() : null;
    const isCash = req.body.paymentMethod === 'cash';

    const tx = await MoiTransaction.create({
      transactionId: `MOI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      weddingId,
      familySide,
      guestId: guest?._id,
      contributorName: guest?.fullName || 'Wedding Guest',
      contributorPhone: guest?.phone,
      moiCardId: card?._id,
      cardCode: card?.serialNumber || card?.cardId,
      collectionExecutiveId: executiveId,
      amount,
      category: isCash ? 'cash' : 'digital',
      paymentMethod: isCash ? 'cash_moi' : 'digital_upi',
      providerReference: req.body.transactionReference || idempotencyKey || undefined,
      transactionStatus: 'completed',
      recordedBy: req.user!.id,
      transactedAt: new Date(),
      notes: req.body.notes || undefined,
    });

    await CollectionExecutive.findByIdAndUpdate(executiveId, {
      $inc: { totalCashCollected: isCash ? amount : 0 },
    });

    res.status(201).json({
      success: true,
      data: {
        id: String(tx._id),
        transactionId: tx.transactionId,
        guestName: tx.contributorName,
        amount: tx.amount,
        paymentMethod: tx.paymentMethod,
        collectorName: fullName,
        status: tx.transactionStatus,
        createdAt: tx.createdAt,
      },
    });
  })
);

router.get(
  '/reports/daily',
  asyncHandler(async (req: Request, res: Response) => {
    const { executiveId, weddingId, familySide } = req.collectorContext!;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const txs = await MoiTransaction.find({
      weddingId,
      familySide,
      collectionExecutiveId: executiveId,
      createdAt: { $gte: todayStart },
    }).lean();

    const cashTotal = txs
      .filter((t) => t.category === 'cash' || t.paymentMethod === 'cash_moi')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalAmount = txs.reduce((s, t) => s + Number(t.amount || 0), 0);

    res.json({
      success: true,
      data: {
        totalAmount,
        cashTotal,
        digitalTotal: totalAmount - cashTotal,
        transactionCount: txs.length,
        guestsServed: new Set(txs.map((t) => String(t.guestId || t.contributorName))).size,
        pendingCount: txs.filter((t) => t.transactionStatus === 'pending').length,
      },
    });
  })
);

router.get(
  '/collection-qr',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.collectorContext!;
    const qr = await getOrCreateActiveCollectionQr({
      weddingId,
      familySide,
      createdBy: req.user!.id,
    });
    res.json({ success: true, data: qr });
  })
);

router.get(
  '/contributors',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.collectorContext!;
    const items = await Contributor.find({ weddingId, familySide }).sort({ lastContributedAt: -1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.post(
  '/contributions/cash',
  asyncHandler(async (req: Request, res: Response) => {
    const { executiveId, weddingId, familySide, fullName } = req.collectorContext!;
    const { contributorName, contributorPhone, familyGroupName, city, amount, notes } = req.body || {};
    if (!contributorName || !amount || Number(amount) <= 0) {
      throw new AppError(400, 'contributorName and positive amount are required', 'VALIDATION_ERROR');
    }
    const contributor = await upsertContributorFromContribution({
      weddingId,
      familySide,
      fullName: contributorName,
      phone: contributorPhone,
      familyGroupName,
      city,
      contributionType: 'money_moi',
      amount: Number(amount),
    });
    const tx = await MoiTransaction.create({
      transactionId: `MOI-CASH-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      weddingId,
      familySide,
      collectionExecutiveId: executiveId,
      contributorName,
      contributorPhone,
      contributorCity: city,
      amount: Number(amount),
      currency: 'INR',
      category: 'cash',
      paymentMethod: 'cash_moi',
      transactionStatus: 'completed',
      recordedBy: req.user!.id,
      notes,
    });
    res.status(201).json({
      success: true,
      data: {
        transaction: tx,
        contributor,
        collectorName: fullName,
      },
    });
  })
);

export default router;
