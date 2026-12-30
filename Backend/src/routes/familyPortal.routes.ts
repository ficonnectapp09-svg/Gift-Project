import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router, Request, Response } from 'express';
import { authenticate, requireFamilyPortal } from '../middleware/auth.js';
import {
  BrideFamily,
  CollectionAssignment,
  CollectionExecutive,
  CollectionQr,
  Contributor,
  EventOwnerAssignment,
  EventReferral,
  EventType,
  GiftCategory,
  GiftProduct,
  GiftRegistry,
  GoldGift,
  GoldRate,
  GroomFamily,
  Guest,
  HostFamily,
  Invitation,
  MoiCard,
  MoiCardBatch,
  MoiTransaction,
  Notification,
  SettlementRecord,
  SettlementRequest,
  TravelGoal,
  User,
  Vendor,
  Wedding,
} from '../models/index.js';
import { recordAuditLog } from '../services/audit.service.js';
import { getOrCreateActiveCollectionQr, rotateCollectionQr } from '../services/collectionQr.service.js';
import { upsertContributorFromContribution } from '../services/contributor.service.js';
import { completeEventLifecycle, getEventCompletionValidation } from '../services/eventLifecycle.service.js';
import { fetchGiftsReceived, fetchVerifiedGiftsGiven } from '../services/giftRelationship.service.js';
import {
  createSmartInvitation,
  generateOrGetMemberReferral,
  getFamilyInvitationAnalytics,
  importFamilyRecipients,
  listFamilyRecipients,
  lookupExistingUserExact,
  removeFamilyRecipient,
  updateFamilyRecipient,
  updateRecipientShareStatus,
  bulkDispatchFamilyRecipients,
} from '../services/smartInvitation.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { createQrTokenBundle } from '../utils/cryptoTokens.js';

const router = Router();
router.use(authenticate, requireFamilyPortal);

router.get(
  '/dashboard',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId, familyCode, familyHeadName } = req.familyContext!;
    const isEventOwnerRole =
      req.user?.userType === 'bride_family' ||
      req.user?.userType === 'groom_family' ||
      req.user?.userType === 'host_family';

    const [wedding, guests, cards, transactions, assignments, gifts, collectionQr, referral, analytics, ownerUser, ownerAssignment] = await Promise.all([
      Wedding.findById(weddingId)
        .select('weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue district state status brideFamilyId groomFamilyId hostFamilyId')
        .lean(),
      Guest.find({ weddingId, familySide, isArchived: false }).select('rsvpStatus attended').lean(),
      MoiCard.find({ weddingId, familySide }).select('cardCode status').lean(),
      MoiTransaction.find({ weddingId, familySide })
        .select('transactionId contributorName amount category paymentMethod transactionStatus createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      CollectionAssignment.find({ weddingId, familySideAccess: { $in: [familySide, 'both'] } })
        .select('collectorUserId status')
        .lean(),
      GiftRegistry.find({ weddingId, familySide }).select('targetAmount confirmedAmount').lean(),
      CollectionQr.findOne({ weddingId, familySide, status: 'active' }).select('qrCodeId publicSlug status').lean(),
      generateOrGetMemberReferral({
        weddingId,
        familySide,
        familyId,
        userId: req.user!.id,
        memberName: req.user?.name,
        memberRole: req.user?.userType,
      }).catch(() => null),
      getFamilyInvitationAnalytics(weddingId, familySide).catch(() => null),
      User.findById(req.user!.id).select('name email phone avatarUrl giftId').lean(),
      isEventOwnerRole
        ? EventOwnerAssignment.findOne({ userId: req.user!.id, weddingId, familySide, status: 'active' })
            .select('role activatedAt')
            .lean()
        : Promise.resolve(null),
    ]);

    let lifetimeSummary: {
      totalGivenMonetary: number;
      totalGivenCount: number;
      nonMonetaryGivenCount: number;
      totalReceivedMonetary: number;
      totalReceivedCount: number;
      nonMonetaryReceivedCount: number;
      relationshipCount: number;
      eventsConductedCount: number;
    } | null = null;

    if (isEventOwnerRole) {
      const [given, received, conductedCount] = await Promise.all([
        fetchVerifiedGiftsGiven(req.user!.id),
        fetchGiftsReceived(req.user!.id),
        EventOwnerAssignment.countDocuments({ userId: req.user!.id, status: { $in: ['active', 'completed'] } }),
      ]);
      const isConfirmed = (e: { status?: string; refundStatus?: string }) =>
        (e.status === 'completed' || e.status === 'paid') && e.refundStatus !== 'refunded';
      const confirmedGiven = given.filter(isConfirmed);
      const confirmedReceived = received.filter(isConfirmed);
      const relIds = new Set<string>();
      for (const g of confirmedGiven) if (g.counterpartyUserId) relIds.add(g.counterpartyUserId);
      for (const r of confirmedReceived) if (r.counterpartyUserId) relIds.add(r.counterpartyUserId);
      lifetimeSummary = {
        totalGivenMonetary: confirmedGiven.reduce((s, g) => s + (g.isPhysicalGift ? 0 : g.amount), 0),
        totalGivenCount: confirmedGiven.length,
        nonMonetaryGivenCount: confirmedGiven.filter((g) => g.isPhysicalGift).length,
        totalReceivedMonetary: confirmedReceived.reduce((s, r) => s + (r.isPhysicalGift ? 0 : r.amount), 0),
        totalReceivedCount: confirmedReceived.length,
        nonMonetaryReceivedCount: confirmedReceived.filter((r) => r.isPhysicalGift).length,
        relationshipCount: relIds.size,
        eventsConductedCount: conductedCount,
      };
    }

    const eventType = wedding?.eventTypeCode
      ? await EventType.findOne({ code: wedding.eventTypeCode }).select('code name structure').lean()
      : null;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const totalCashMoi = transactions
      .filter((t) => t.category === 'cash' || t.paymentMethod === 'cash_moi')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const totalDigitalMoi = transactions
      .filter((t) => t.category !== 'cash' && t.paymentMethod !== 'cash_moi')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const todayCollection = transactions
      .filter((t) => new Date(t.createdAt) >= todayStart)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const daysRemaining = wedding?.weddingDate
      ? Math.max(0, Math.ceil((new Date(wedding.weddingDate).getTime() - Date.now()) / 86400000))
      : undefined;

    const isDualEvent = eventType?.structure === 'dual' || wedding?.eventStructure === 'dual';
    const missingSide = familySide === 'bride' ? 'groom' : familySide === 'groom' ? 'bride' : null;
    const hasSecondFamily = Boolean(
      missingSide === 'groom'
        ? wedding?.groomFamilyId
        : missingSide === 'bride'
          ? wedding?.brideFamilyId
          : false
    );

    res.json({
      success: true,
      data: {
        user: ownerUser
          ? {
              id: String(ownerUser._id),
              giftId: ownerUser.giftId || `GP-${String(ownerUser._id).slice(-8).toUpperCase()}`,
              name: ownerUser.name,
              email: ownerUser.email,
              phone: ownerUser.phone,
              avatarUrl: ownerUser.avatarUrl,
            }
          : null,
        eventOwner: ownerAssignment
          ? {
              assignmentId: String(ownerAssignment._id),
              role: ownerAssignment.role,
              activatedAt: ownerAssignment.activatedAt,
            }
          : null,
        lifetimeSummary,
        wedding: wedding
          ? {
              ...wedding,
              daysRemaining,
            }
          : {},
        eventType,
        secondFamilyOnboarding: {
          eligible: Boolean(
            isDualEvent &&
              isEventOwnerRole &&
              missingSide &&
              !hasSecondFamily &&
              wedding?.status !== 'completed' &&
              wedding?.status !== 'cancelled'
          ),
          missingSide,
          hasSecondFamily,
        },
        invitingFamily: {
          familyId,
          familySide,
          familyCode,
          familyHeadName,
        },
        collectionQr,
        referral,
        invitationAnalytics: analytics?.summary || null,
        guestStats: {
          totalGuests: guests.length,
          confirmedGuests: guests.filter((g) => g.rsvpStatus === 'accepted').length,
          pendingRsvp: guests.filter((g) => g.rsvpStatus === 'pending').length,
          attendedGuests: guests.filter((g) => g.attended).length,
        },
        moiStats: {
          totalCardsGenerated: cards.length,
          totalCardsAssigned: cards.filter((c) => Boolean(c.assignedGuestId)).length,
          totalActiveCards: cards.filter((c) => c.status === 'active' || c.status === 'issued').length,
          totalBlockedCards: cards.filter((c) => c.status === 'inactive' || c.status === 'lost').length,
          totalCashMoi,
          totalDigitalMoi,
          totalCollection: totalCashMoi + totalDigitalMoi,
        },
        collectorStats: {
          totalCollectors: assignments.length,
          todayCollection,
        },
        giftStats: {
          totalGiftContributions: gifts.reduce((s, g) => s + Number(g.confirmedAmount || 0), 0),
          goldCount: gifts.filter((g) => String(g.fulfillmentNotes || '').toLowerCase().includes('gold')).length,
        },
        collectionTrend: [],
        recentTransactions: transactions.slice(0, 10).map((t) => ({
          id: String(t._id),
          transactionId: t.transactionId,
          guestName: t.contributorName,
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
    const { weddingId, familySide, familyId } = req.familyContext!;
    const [wedding, family] = await Promise.all([
      Wedding.findById(weddingId).lean(),
      familySide === 'groom' ? GroomFamily.findById(familyId).lean() : BrideFamily.findById(familyId).lean(),
    ]);
    res.json({
      success: true,
      data: {
        ...wedding,
        venueAddress: wedding?.address,
        familyHeadName: family?.familyHeadName,
        contactName: family?.contactPersonName,
        contactPhone: family?.phone,
        contactEmail: family?.email,
      },
    });
  })
);

router.get(
  '/guests',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const filter: Record<string, unknown> = { weddingId, familySide, isArchived: false };
    if (req.query.rsvpStatus && req.query.rsvpStatus !== 'all') {
      filter.rsvpStatus = req.query.rsvpStatus === 'confirmed' ? 'accepted' : req.query.rsvpStatus;
    }
    const guests = await Guest.find(filter).sort({ createdAt: -1 }).lean();
    res.json({
      success: true,
      data: guests.map((g) => ({
        ...g,
        id: String(g._id),
        mobileNumber: g.phone,
        attendanceStatus: g.attended ? 'attended' : 'not_attended',
      })),
    });
  })
);

router.post(
  '/guests',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const phone = String(req.body.mobileNumber || req.body.phone || '').trim();
    const fullName = String(req.body.fullName || '').trim();
    if (!fullName || !phone) {
      throw new AppError(400, 'Full name and mobile number are required', 'VALIDATION_ERROR');
    }
    const guest = await Guest.create({
      guestCode: `GST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      weddingId,
      familySide,
      familyId,
      fullName,
      phone,
      email: req.body.email || undefined,
      relationship: req.body.relationship || undefined,
      city: req.body.city || undefined,
      address: req.body.address || undefined,
      notes: req.body.notes || undefined,
    });
    res.status(201).json({ success: true, data: guest });
  })
);

router.get(
  '/guests/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const guest = await Guest.findOne({ _id: req.params.id, weddingId, familySide, isArchived: false }).lean();
    if (!guest) {
      throw new AppError(404, 'Guest not found', 'NOT_FOUND');
    }
    res.json({
      success: true,
      data: {
        ...guest,
        id: String(guest._id),
        mobileNumber: guest.phone,
        attendanceStatus: guest.attended ? 'attended' : 'not_attended',
      },
    });
  })
);

router.put(
  '/guests/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const guest = await Guest.findOneAndUpdate(
      { _id: req.params.id, weddingId, familySide },
      {
        ...(req.body.fullName ? { fullName: req.body.fullName } : {}),
        ...(req.body.mobileNumber || req.body.phone ? { phone: req.body.mobileNumber || req.body.phone } : {}),
        ...(req.body.email !== undefined ? { email: req.body.email } : {}),
        ...(req.body.relationship !== undefined ? { relationship: req.body.relationship } : {}),
        ...(req.body.city !== undefined ? { city: req.body.city } : {}),
        ...(req.body.address !== undefined ? { address: req.body.address } : {}),
        ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
      },
      { new: true }
    );
    if (!guest) {
      throw new AppError(404, 'Guest not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: guest });
  })
);

router.get(
  '/moi-cards',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const filter: Record<string, unknown> = { weddingId, familySide };
    if (req.query.status && req.query.status !== 'all') {
      if (req.query.status === 'blocked') filter.status = 'inactive';
      else if (req.query.status === 'assigned') filter.assignedGuestId = { $ne: null };
      else if (req.query.status === 'unassigned') filter.assignedGuestId = null;
      else filter.status = req.query.status;
    }
    const cards = await MoiCard.find(filter).populate('assignedGuestId', 'fullName').sort({ createdAt: -1 }).lean();
    res.json({
      success: true,
      data: cards.map((c) => ({
        ...c,
        id: String(c._id),
        qrToken: c.qrTokenId,
        designColor: c.cardColorHex,
        assignedGuestName: (c.assignedGuestId as { fullName?: string } | undefined)?.fullName,
      })),
    });
  })
);

router.post(
  '/moi-cards/batches',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const quantity = Math.min(Math.max(Number(req.body.quantity || 10), 1), 500);
    const cardColorHex = String(req.body.designColor || '#7C1D3A');
    const cardType = req.body.cardType === 'physical' ? 'Physical QR' : 'Digital QR';

    const batchCode = `BCH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const batch = await MoiCardBatch.create({
      batchCode,
      weddingId,
      familySide,
      familyId,
      quantity,
      serialPrefix: batchCode,
      serialStart: 1,
      serialEnd: quantity,
      templateName: cardType,
      cardColorHex,
      generatedBy: req.user!.id,
    });

    const docs = Array.from({ length: quantity }).map((_, idx) => {
      const cardId = `MC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const bundle = createQrTokenBundle({ cardId, weddingId, familySide });
      return {
        cardId,
        serialNumber: `${batch.batchCode}-${String(idx + 1).padStart(3, '0')}`,
        batchId: batch._id,
        weddingId,
        familySide,
        familyId,
        templateName: cardType,
        cardColorHex,
        qrTokenId: bundle.qrTokenId,
        qrTokenHash: bundle.qrTokenHash,
        qrSignature: bundle.qrSignature,
        status: 'active',
        activatedAt: new Date(),
      };
    });

    const created = await MoiCard.insertMany(docs);
    res.status(201).json({ success: true, data: { batch, count: created.length } });
  })
);

router.patch(
  '/moi-cards/:id/status',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const nextStatus = req.body.status === 'blocked' ? 'inactive' : req.body.status || 'active';
    const card = await MoiCard.findOneAndUpdate(
      { _id: req.params.id, weddingId, familySide },
      { status: nextStatus },
      { new: true }
    );
    if (!card) {
      throw new AppError(404, 'Moi card not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: card });
  })
);

router.get(
  '/moi-transactions',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const filter: Record<string, unknown> = { weddingId, familySide };
    if (req.query.paymentMethod && req.query.paymentMethod !== 'all') {
      if (req.query.paymentMethod === 'cash') filter.category = 'cash';
      else if (req.query.paymentMethod === 'upi') filter.paymentMethod = 'digital_upi';
      else if (req.query.paymentMethod === 'qr_card') filter.category = 'qr';
    }
    const txs = await MoiTransaction.find(filter)
      .populate('collectionExecutiveId', 'fullName')
      .sort({ createdAt: -1 })
      .lean();
    res.json({
      success: true,
      data: txs.map((t) => ({
        ...t,
        id: String(t._id),
        guestName: t.contributorName,
        collectorName: (t.collectionExecutiveId as { fullName?: string } | undefined)?.fullName || '—',
        status: t.transactionStatus,
      })),
    });
  })
);

router.get(
  '/collectors',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const assignments = await CollectionAssignment.find({
      weddingId,
      familySideAccess: { $in: [familySide, 'both'] },
    })
      .populate('executiveId')
      .lean();
    res.json({
      success: true,
      data: assignments.map((a) => {
        const exec = a.executiveId as unknown as Record<string, unknown>;
        return {
          id: String(exec?._id || a._id),
          fullName: exec?.fullName || 'Collector',
          mobileNumber: exec?.phone,
          email: exec?.email,
          totalCollected: exec?.totalCashCollected || 0,
          status: exec?.status || a.status,
        };
      }),
    });
  })
);

router.post(
  '/collectors',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const fullName = String(req.body.fullName || '').trim();
    const phone = String(req.body.mobileNumber || '').trim();
    const email = String(req.body.email || `collector.${Date.now()}@wedding.local`).trim().toLowerCase();
    if (!fullName || !phone) {
      throw new AppError(400, 'Collector name and mobile number are required', 'VALIDATION_ERROR');
    }
    const passwordHash = await bcrypt.hash('Collector@123', 10);
    const user = await User.create({
      name: fullName,
      email,
      phone,
      passwordHash,
      userType: 'collection_executive',
      familySideScope: familySide,
      status: 'active',
    });
    const executive = await CollectionExecutive.create({
      executiveCode: `CE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      userId: user._id,
      fullName,
      email,
      phone,
      status: 'active',
      isVerified: true,
    });
    await CollectionAssignment.create({
      assignmentCode: `ASG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      executiveId: executive._id,
      weddingId,
      familySideAccess: familySide,
      counterLabel: req.body.responsibility || 'Main Counter',
      shiftDate: new Date(),
      status: 'active',
      assignedBy: req.user!.id,
    });
    res.status(201).json({ success: true, data: executive });
  })
);

router.patch(
  '/collectors/:id/status',
  asyncHandler(async (req: Request, res: Response) => {
    const exec = await CollectionExecutive.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status === 'suspended' ? 'suspended' : 'active' },
      { new: true }
    );
    if (!exec) {
      throw new AppError(404, 'Collector not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: exec });
  })
);

router.get(
  '/gifts',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const gifts = await GiftRegistry.find({ weddingId, familySide })
      .populate('productId', 'name')
      .sort({ createdAt: -1 })
      .lean();
    res.json({
      success: true,
      data: gifts.map((g) => ({
        ...g,
        id: String(g._id),
        name: (g.productId as { name?: string } | undefined)?.name || g.fulfillmentNotes || g.registryCode,
        estimatedValue: g.targetAmount,
        contributionReceived: g.confirmedAmount,
        status: g.fulfillmentStatus,
      })),
    });
  })
);

async function ensureCatalogRefs() {
  const [cat, vendor] = await Promise.all([
    GiftCategory.findOne().lean(),
    Vendor.findOne().lean(),
  ]);
  const categoryDoc =
    cat ||
    (await GiftCategory.create({
      name: 'Family Custom Gifts',
      slug: `family-custom-${Date.now()}`,
      isActive: true,
    }));
  const vendorDoc =
    vendor ||
    (await Vendor.create({
      vendorCode: `VND-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      businessName: 'Family Registry',
      contactName: 'Family',
      email: 'registry@wedding.local',
      phone: '9000000000',
      status: 'active',
    }));
  return { categoryId: categoryDoc._id, vendorId: vendorDoc._id };
}

router.post(
  '/gifts',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const { categoryId, vendorId } = await ensureCatalogRefs();
    const product = await GiftProduct.create({
      sku: `SKU-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      name: req.body.name || 'Gift Item',
      categoryId,
      vendorId,
      price: Number(req.body.estimatedValue || 0) || 1000,
    });
    const gift = await GiftRegistry.create({
      registryCode: `GFT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      weddingId,
      familySide,
      familyId,
      productId: product._id,
      vendorId,
      categoryId,
      fulfillmentNotes: req.body.description || req.body.name || undefined,
      targetAmount: Number(req.body.estimatedValue || 0) || 1000,
    });
    res.status(201).json({ success: true, data: gift });
  })
);

router.get(
  '/gold-gifts',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const gifts = await GiftRegistry.find({ weddingId, familySide, fulfillmentNotes: /gold/i }).lean();
    res.json({ success: true, data: gifts });
  })
);

router.post(
  '/gold-gifts',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const { categoryId, vendorId } = await ensureCatalogRefs();
    const label = `${req.body.itemName || 'Gold Gift'} (${req.body.weight || 0}g)`;
    const product = await GiftProduct.create({
      sku: `GLD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      name: label,
      categoryId,
      vendorId,
      price: 1,
    });
    const gift = await GiftRegistry.create({
      registryCode: `GLD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      weddingId,
      familySide,
      familyId,
      productId: product._id,
      vendorId,
      categoryId,
      fulfillmentNotes: `Gold (${req.body.goldType || '22K'}) • Donor: ${req.body.donorName || 'Family'}`,
      targetAmount: 1,
    });
    res.status(201).json({ success: true, data: gift });
  })
);

router.get(
  '/honeymoon',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const goals = await TravelGoal.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: goals });
  })
);

router.post(
  '/honeymoon',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const goal = await TravelGoal.create({
      goalCode: `TRV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      weddingId,
      familySide,
      familyId,
      destination: req.body.destination || 'Honeymoon Trip',
      description: req.body.description || undefined,
      targetAmount: Number(req.body.sponsorshipTarget || 50000),
    });
    res.status(201).json({ success: true, data: goal });
  })
);

router.get(
  '/invitations',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const items = await Invitation.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.get(
  '/rsvp',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const guests = await Guest.find({ weddingId, familySide, isArchived: false }).lean();
    res.json({
      success: true,
      data: guests.map((g) => ({
        id: String(g._id),
        guestName: g.fullName,
        attendeeCount: g.invitedCount,
        rsvpStatus: g.rsvpStatus,
        notes: g.notes,
        updatedAt: g.updatedAt,
      })),
    });
  })
);

router.get(
  '/attendance',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const guests = await Guest.find({ weddingId, familySide, isArchived: false }).lean();
    res.json({
      success: true,
      data: guests.map((g) => ({
        id: String(g._id),
        guestId: String(g._id),
        guestName: g.fullName,
        attendanceStatus: g.attended ? 'attended' : 'not_attended',
        updatedAt: g.attendedAt || g.updatedAt,
      })),
    });
  })
);

router.post(
  '/attendance/:guestId/check-in',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const guest = await Guest.findOneAndUpdate(
      { _id: req.params.guestId, weddingId, familySide },
      { attended: true, attendedAt: new Date() },
      { new: true }
    );
    if (!guest) {
      throw new AppError(404, 'Guest not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: guest });
  })
);

router.get(
  '/reports',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const [guests, txs] = await Promise.all([
      Guest.countDocuments({ weddingId, familySide, isArchived: false }),
      MoiTransaction.find({ weddingId, familySide }).lean(),
    ]);
    const cashMoi = txs
      .filter((t) => t.category === 'cash' || t.paymentMethod === 'cash_moi')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const digitalMoi = txs
      .filter((t) => t.category !== 'cash' && t.paymentMethod !== 'cash_moi')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    res.json({
      success: true,
      data: {
        summary: {
          totalGuests: guests,
          totalMoiCollected: cashMoi + digitalMoi,
          cashMoi,
          digitalMoi,
        },
      },
    });
  })
);

router.get(
  '/collection-qr',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const qr = await getOrCreateActiveCollectionQr({
      weddingId,
      familySide,
      familyId,
      createdBy: req.user!.id,
    });
    res.json({ success: true, data: qr });
  })
);

router.post(
  '/collection-qr/rotate',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const qr = await rotateCollectionQr({
      weddingId,
      familySide,
      familyId,
      reason: req.body?.reason,
      createdBy: req.user!.id,
    });
    res.json({ success: true, data: qr });
  })
);

router.post(
  '/collection-qr/block',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const updated = await CollectionQr.findOneAndUpdate(
      { weddingId, familySide, status: 'active' },
      { $set: { status: 'blocked', blockedAt: new Date(), blockReason: req.body?.reason || 'Blocked by family' } },
      { new: true }
    ).lean();
    if (!updated) {
      throw new AppError(404, 'No active collection QR found', 'QR_NOT_FOUND');
    }
    res.json({ success: true, data: updated });
  })
);

router.get(
  '/event-profile',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const wedding = await Wedding.findById(weddingId).lean();
    const eventType = wedding?.eventTypeCode ? await EventType.findOne({ code: wedding.eventTypeCode }).lean() : null;
    const familyModel = familySide === 'groom' ? GroomFamily : familySide === 'host' ? HostFamily : BrideFamily;
    const family = await familyModel.findById(familyId).lean();
    res.json({
      success: true,
      data: {
        event: wedding,
        eventType,
        family,
      },
    });
  })
);

router.patch(
  '/event-profile',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId } = req.familyContext!;
    const { honoreeName, dynamicProfile, greetingConfig, venue, address } = req.body || {};
    const updated = await Wedding.findByIdAndUpdate(
      weddingId,
      {
        $set: {
          ...(honoreeName !== undefined ? { honoreeName } : {}),
          ...(dynamicProfile !== undefined ? { dynamicProfile } : {}),
          ...(greetingConfig !== undefined ? { greetingConfig } : {}),
          ...(venue !== undefined ? { venue } : {}),
          ...(address !== undefined ? { address } : {}),
        },
      },
      { new: true }
    ).lean();
    res.json({ success: true, data: updated });
  })
);

router.get(
  '/contributors',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const items = await Contributor.find({ weddingId, familySide }).sort({ lastContributedAt: -1, createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.post(
  '/contributors/record',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const { fullName, phone, familyGroupName, city, contributionType, amount, notes } = req.body || {};
    if (!fullName || !amount) {
      throw new AppError(400, 'fullName and amount are required', 'VALIDATION_ERROR');
    }
    const contributor = await upsertContributorFromContribution({
      weddingId,
      familySide,
      familyId,
      fullName,
      phone,
      familyGroupName,
      city,
      contributionType: contributionType || 'money_moi',
      amount: Number(amount),
    });
    const tx = await MoiTransaction.create({
      transactionId: `MOI-FAM-${Date.now().toString(36).toUpperCase()}`,
      weddingId,
      familySide,
      familyId,
      contributorName: fullName,
      contributorPhone: phone,
      contributorCity: city,
      amount: Number(amount),
      currency: 'INR',
      category: 'cash',
      paymentMethod: 'cash_moi',
      transactionStatus: 'completed',
      recordedBy: req.user!.id,
      notes,
    });
    res.status(201).json({ success: true, data: { contributor, transaction: tx } });
  })
);

// Single-active-collector assignment/replacement per participating family event
router.post(
  '/collectors/assign-single',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const { executiveId, counterLabel } = req.body || {};
    if (!executiveId) {
      throw new AppError(400, 'executiveId is required', 'VALIDATION_ERROR');
    }
    await CollectionAssignment.updateMany(
      { weddingId, familySideAccess: familySide, status: { $in: ['assigned', 'active'] } },
      { $set: { status: 'revoked', acknowledgementRemarks: 'Replaced by authorized family representative' } }
    );
    const assignment = await CollectionAssignment.create({
      assignmentCode: `ASG-${Date.now().toString(36).toUpperCase()}`,
      executiveId,
      weddingId,
      familySideAccess: familySide,
      counterLabel: counterLabel || 'Primary Desk',
      shiftDate: new Date(),
      status: 'active',
      assignedBy: req.user!.id,
    });
    res.status(201).json({ success: true, data: assignment });
  })
);

router.get(
  '/gold-gifts',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const [items, rates] = await Promise.all([
      GoldGift.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean(),
      GoldRate.find({ isActive: true }).lean(),
    ]);
    res.json({ success: true, data: { items, rates, gramsPerSovereign: 8 } });
  })
);

router.get(
  '/referrals',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const items = await EventReferral.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.get(
  '/my-active-events',
  asyncHandler(async (req: Request, res: Response) => {
    const assignments = await EventOwnerAssignment.find({
      userId: req.user!.id,
      status: 'active',
    })
      .populate('weddingId', 'weddingCode eventName brideName groomName honoreeName weddingDate status collectionStatus')
      .lean();
    res.json({ success: true, data: assignments });
  })
);

router.get(
  '/completion-check',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId } = req.familyContext!;
    const validation = await getEventCompletionValidation(weddingId);
    res.json({ success: true, data: validation });
  })
);

router.post(
  '/complete-event',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId } = req.familyContext!;
    const result = await completeEventLifecycle(weddingId, req);
    res.json({ success: true, data: result });
  })
);

router.get(
  '/settlements',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const [requests, records] = await Promise.all([
      SettlementRequest.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean(),
      SettlementRecord.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean(),
    ]);
    res.json({ success: true, data: { requests, records } });
  })
);

router.get(
  '/notifications',
  asyncHandler(async (req: Request, res: Response) => {
    const items = await Notification.find({ recipientUserId: req.user!.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ success: true, data: items });
  })
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await Notification.findOneAndUpdate(
      { _id: String(req.params.id), recipientUserId: req.user!.id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    ).lean();
    res.json({ success: true, data: updated });
  })
);

router.post(
  '/notifications/read-all',
  asyncHandler(async (req: Request, res: Response) => {
    await Notification.updateMany(
      { recipientUserId: req.user!.id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    res.json({ success: true, message: 'All notifications marked as read' });
  })
);

// Family Events & Schedule (fixes 404 on /family-portal/events)
router.get(
  '/events',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId } = req.familyContext!;
    const wedding = await Wedding.findById(weddingId).lean();
    const scheduleItems = Array.isArray((wedding?.dynamicProfile as Record<string, unknown>)?.events)
      ? ((wedding?.dynamicProfile as Record<string, unknown>).events as unknown[])
      : [];
    res.json({ success: true, data: scheduleItems });
  })
);

router.post(
  '/events',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId } = req.familyContext!;
    const wedding = await Wedding.findById(weddingId);
    if (!wedding) throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
    const dp = (wedding.dynamicProfile || {}) as Record<string, unknown>;
    const existing = Array.isArray(dp.events) ? dp.events : [];
    const entry = {
      _id: `EVT-${Date.now().toString(36).toUpperCase()}`,
      title: String(req.body?.title || 'Ceremony').trim(),
      date: req.body?.date || wedding.weddingDate,
      time: String(req.body?.time || wedding.weddingTime || '').trim(),
      venue: String(req.body?.venue || wedding.venue || '').trim(),
      description: String(req.body?.description || '').trim(),
      createdAt: new Date().toISOString(),
    };
    wedding.set('dynamicProfile', { ...dp, events: [...existing, entry] });
    await wedding.save();
    res.status(201).json({ success: true, data: entry });
  })
);

// Exact-match User Lookup (verified mobile or Gift ID)
router.post(
  '/users/lookup',
  asyncHandler(async (req: Request, res: Response) => {
    const match = await lookupExistingUserExact({
      phone: req.body?.phone,
      giftId: req.body?.giftId,
    });
    res.json({ success: true, data: match });
  })
);

// Smart Digital Invitations CRUD & Analytics
router.post(
  '/invitations',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const result = await createSmartInvitation({
      weddingId,
      familySide,
      createdBy: req.user!.id,
      title: String(req.body?.title || 'Event Invitation'),
      eventMessage: req.body?.eventMessage,
      channelType: req.body?.channelType,
      templateName: req.body?.templateName,
      accessMode: req.body?.accessMode,
      targetUserId: req.body?.targetUserId,
      targetName: req.body?.targetName,
    });
    res.status(result.reused ? 200 : 201).json({ success: true, data: result.invitation, reused: result.reused });
  })
);

router.patch(
  '/invitations/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const inv = await Invitation.findOneAndUpdate(
      { _id: String(req.params.id), weddingId, familySide: { $in: [familySide, 'both'] } },
      {
        $set: {
          ...(req.body?.title ? { title: String(req.body.title).trim() } : {}),
          ...(req.body?.eventMessage !== undefined ? { eventMessage: String(req.body.eventMessage).trim() } : {}),
          ...(req.body?.templateName ? { templateName: String(req.body.templateName).trim() } : {}),
        },
      },
      { new: true }
    ).lean();
    if (!inv) throw new AppError(404, 'Invitation not found', 'INVITATION_NOT_FOUND');
    res.json({ success: true, data: inv });
  })
);

router.post(
  '/invitations/:id/revoke',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const inv = await Invitation.findOneAndUpdate(
      { _id: String(req.params.id), weddingId, familySide: { $in: [familySide, 'both'] } },
      { $set: { status: 'revoked', revokedAt: new Date() } },
      { new: true }
    ).lean();
    if (!inv) throw new AppError(404, 'Invitation not found', 'INVITATION_NOT_FOUND');
    res.json({ success: true, data: inv });
  })
);

router.post(
  '/invitations/:id/send',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const inv = await Invitation.findOne({ _id: String(req.params.id), weddingId, familySide: { $in: [familySide, 'both'] } }).lean();
    if (!inv) throw new AppError(404, 'Invitation not found', 'INVITATION_NOT_FOUND');
    res.json({ success: true, data: { invitation: inv, dispatched: true } });
  })
);

router.get(
  '/invitations/analytics',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const analytics = await getFamilyInvitationAnalytics(weddingId, familySide);
    res.json({ success: true, data: analytics });
  })
);

router.get(
  '/invitations/recipients',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const items = await listFamilyRecipients({
      weddingId,
      familySide,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    });
    res.json({ success: true, data: items });
  })
);

router.post(
  '/invitations/recipients',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const contacts = Array.isArray(req.body?.contacts) ? req.body.contacts : [];
    if (contacts.length === 0) {
      throw new AppError(400, 'Please select at least one contact to import', 'EMPTY_CONTACTS');
    }
    const result = await importFamilyRecipients({
      weddingId,
      familyId,
      familySide,
      referringUserId: req.user!.id,
      familyDisplayName: req.user?.name,
      contacts,
    });
    res.status(201).json({ success: true, data: result });
  })
);

router.patch(
  '/invitations/recipients/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const updated = await updateFamilyRecipient({
      id: String(req.params.id),
      weddingId,
      familySide,
      displayName: req.body?.displayName,
      phone: req.body?.phone,
      email: req.body?.email,
      preferredChannel: req.body?.preferredChannel,
      optedOut: req.body?.optedOut,
    });
    if (!updated) throw new AppError(404, 'Recipient not found', 'RECIPIENT_NOT_FOUND');
    res.json({ success: true, data: updated });
  })
);

router.delete(
  '/invitations/recipients/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const removed = await removeFamilyRecipient({
      id: String(req.params.id),
      weddingId,
      familySide,
    });
    if (!removed) throw new AppError(404, 'Recipient not found', 'RECIPIENT_NOT_FOUND');
    res.json({ success: true, data: { deleted: true } });
  })
);

router.post(
  '/invitations/recipients/bulk-send',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const recipientIds = Array.isArray(req.body?.recipientIds) ? req.body.recipientIds : [];
    const channel = (req.body?.channel || 'whatsapp') as 'whatsapp' | 'sms' | 'email';
    if (recipientIds.length === 0) {
      throw new AppError(400, 'Please select at least one recipient', 'NO_RECIPIENTS');
    }
    const result = await bulkDispatchFamilyRecipients({
      weddingId,
      familySide,
      recipientIds,
      channel,
      mode: req.body?.mode === 'composer' ? 'composer' : 'provider',
      customMessage: req.body?.customMessage,
      resendFailedOnly: Boolean(req.body?.resendFailedOnly),
    });
    res.json({ success: true, data: result });
  })
);

router.post(
  '/invitations/recipients/:id/share-status',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const deliveryStatus = req.body?.deliveryStatus as
      | 'share_initiated'
      | 'awaiting_confirmation'
      | 'owner_confirmed_sent'
      | 'failed';
    if (!['share_initiated', 'awaiting_confirmation', 'owner_confirmed_sent', 'failed'].includes(deliveryStatus)) {
      throw new AppError(400, 'Invalid deliveryStatus value', 'VALIDATION_ERROR');
    }
    const updated = await updateRecipientShareStatus({
      id: String(req.params.id),
      weddingId,
      familySide,
      deliveryStatus,
      channel: req.body?.channel,
      failureReason: req.body?.failureReason,
    });
    if (!updated) throw new AppError(404, 'Recipient not found', 'RECIPIENT_NOT_FOUND');
    res.json({ success: true, data: updated });
  })
);

router.post(
  '/invitations/recipients/:id/resend',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide } = req.familyContext!;
    const result = await bulkDispatchFamilyRecipients({
      weddingId,
      familySide,
      recipientIds: [String(req.params.id)],
      channel: (req.body?.channel || 'sms') as 'whatsapp' | 'sms' | 'email',
      customMessage: req.body?.customMessage,
      resendFailedOnly: true,
    });
    res.json({ success: true, data: result });
  })
);

router.post(
  '/referrals/generate',
  asyncHandler(async (req: Request, res: Response) => {
    const { weddingId, familySide, familyId } = req.familyContext!;
    const referral = await generateOrGetMemberReferral({
      weddingId,
      familySide,
      familyId,
      userId: req.user!.id,
      memberName: req.body?.memberName || req.user?.name,
      memberRole: req.user!.userType,
    });
    res.status(201).json({ success: true, data: referral });
  })
);

router.post(
  '/lookup-user',
  asyncHandler(async (req: Request, res: Response) => {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      throw new AppError(400, 'Please enter a mobile number or Gift ID to search', 'VALIDATION_ERROR');
    }
    const isGiftId = /^GP-/i.test(query);
    const found = await lookupExistingUserExact(isGiftId ? { giftId: query.toUpperCase() } : { phone: query });
    res.json({ success: true, data: found });
  })
);

router.post(
  '/onboard-second-family',
  asyncHandler(async (req: Request, res: Response) => {
    if (
      req.user?.userType !== 'bride_family' &&
      req.user?.userType !== 'groom_family'
    ) {
      throw new AppError(403, 'Only an authorized dual-family Event Owner can onboard the second family.', 'FORBIDDEN');
    }
    const { weddingId, familySide } = req.familyContext!;
    if (familySide !== 'bride' && familySide !== 'groom') {
      throw new AppError(400, 'Second family onboarding is only available for dual-family events.', 'NOT_DUAL_EVENT');
    }

    const wedding = await Wedding.findById(weddingId);
    if (!wedding) {
      throw new AppError(404, 'Event not found', 'WEDDING_NOT_FOUND');
    }
    if (wedding.status === 'completed' || wedding.status === 'cancelled') {
      throw new AppError(400, 'Cannot onboard a second family for a completed or cancelled event.', 'EVENT_CLOSED');
    }

    const targetSide: 'bride' | 'groom' = familySide === 'bride' ? 'groom' : 'bride';
    if ((targetSide === 'groom' && wedding.groomFamilyId) || (targetSide === 'bride' && wedding.brideFamilyId)) {
      throw new AppError(409, `The ${targetSide} family is already onboarded for this event.`, 'SECOND_FAMILY_EXISTS');
    }

    const {
      familyHeadName,
      contactPersonName,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      targetUserId,
    } = req.body || {};

    const cleanHead = String(familyHeadName || '').trim();
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanHead || cleanPhone.length !== 10 || !cleanEmail) {
      throw new AppError(
        400,
        'Family head name, valid 10-digit mobile number, and email address are required.',
        'VALIDATION_ERROR'
      );
    }

    // Resolve existing verified User without creating duplicate User accounts or setting passwords
    let matchedUser = targetUserId ? await User.findById(targetUserId).lean() : null;
    if (!matchedUser) {
      matchedUser = await User.findOne({
        $or: [{ phone: cleanPhone }, { email: cleanEmail }],
      }).lean();
    }

    const isApprovedEvent = wedding.status === 'upcoming' || wedding.status === 'ongoing';
    const approvalStatus = isApprovedEvent ? 'approved' : 'pending';

    let createdFamily: any;
    if (targetSide === 'groom') {
      createdFamily = await GroomFamily.findOne({
        $or: [...(matchedUser ? [{ userId: matchedUser._id }] : []), { email: cleanEmail }, { phone: cleanPhone }],
      });
      if (!createdFamily) {
        createdFamily = await GroomFamily.create({
          familyCode: generateCode('GRF'),
          familySide: 'groom',
          userId: matchedUser?._id,
          familyHeadName: cleanHead,
          contactPersonName: String(contactPersonName || cleanHead).trim(),
          phone: cleanPhone,
          email: cleanEmail,
          address: address ? String(address).trim() : wedding.address,
          city: city ? String(city).trim() : wedding.district,
          state: state ? String(state).trim() : wedding.state,
          pincode: pincode ? String(pincode).trim() : wedding.pincode,
          approvalStatus,
          accountStatus: 'active',
          assignedWeddings: [wedding._id],
        });
      } else {
        await GroomFamily.findByIdAndUpdate(createdFamily._id, {
          $addToSet: { assignedWeddings: wedding._id },
          ...(matchedUser && !createdFamily.userId ? { $set: { userId: matchedUser._id } } : {}),
          ...(isApprovedEvent ? { $set: { approvalStatus: 'approved' } } : {}),
        });
      }
      wedding.groomFamilyId = createdFamily._id;
    } else {
      createdFamily = await BrideFamily.findOne({
        $or: [...(matchedUser ? [{ userId: matchedUser._id }] : []), { email: cleanEmail }, { phone: cleanPhone }],
      });
      if (!createdFamily) {
        createdFamily = await BrideFamily.create({
          familyCode: generateCode('BRF'),
          familySide: 'bride',
          userId: matchedUser?._id,
          familyHeadName: cleanHead,
          contactPersonName: String(contactPersonName || cleanHead).trim(),
          phone: cleanPhone,
          email: cleanEmail,
          address: address ? String(address).trim() : wedding.address,
          city: city ? String(city).trim() : wedding.district,
          state: state ? String(state).trim() : wedding.state,
          pincode: pincode ? String(pincode).trim() : wedding.pincode,
          approvalStatus,
          accountStatus: 'active',
          assignedWeddings: [wedding._id],
        });
      } else {
        await BrideFamily.findByIdAndUpdate(createdFamily._id, {
          $addToSet: { assignedWeddings: wedding._id },
          ...(matchedUser && !createdFamily.userId ? { $set: { userId: matchedUser._id } } : {}),
          ...(isApprovedEvent ? { $set: { approvalStatus: 'approved' } } : {}),
        });
      }
      wedding.brideFamilyId = createdFamily._id;
    }

    await wedding.save();

    await getOrCreateActiveCollectionQr({
      weddingId: String(wedding._id),
      familySide: targetSide,
      createdBy: String(matchedUser?._id || req.user!.id),
    });

    if (matchedUser) {
      await EventOwnerAssignment.findOneAndUpdate(
        { userId: matchedUser._id, weddingId: wedding._id, familySide: targetSide },
        {
          $set: {
            familyId: createdFamily._id,
            role: 'event_owner',
            status: isApprovedEvent ? 'active' : 'pending',
            ...(isApprovedEvent ? { activatedAt: new Date() } : {}),
          },
        },
        { upsert: true, new: true }
      );
      await Notification.create({
        notificationCode: `NTF-2ND-${Date.now().toString(36).toUpperCase()}`,
        recipientUserId: matchedUser._id,
        channel: 'in_app',
        templateKey: 'second_family_onboarded',
        title: `${targetSide === 'groom' ? 'Groom' : 'Bride'} Family Access Assigned`,
        message: `You have been onboarded as the ${targetSide === 'groom' ? 'Groom' : 'Bride'} Family for ${wedding.eventName}. Log in to the Family Website or Family App with your existing Gift Project credentials.`,
        module: 'weddings',
        relatedRecordId: String(wedding._id),
        deliveryStatus: 'sent',
      }).catch(() => {});
    }

    await recordAuditLog({
      req,
      action: 'SECOND_FAMILY_ONBOARDED',
      module: 'weddings',
      recordId: String(wedding._id),
      newValues: {
        targetSide,
        familyId: String(createdFamily._id),
        familyCode: createdFamily.familyCode,
        linkedUserId: matchedUser ? String(matchedUser._id) : null,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        family: createdFamily,
        familySide: targetSide,
        userLinked: Boolean(matchedUser),
        message: matchedUser
          ? `${targetSide === 'groom' ? 'Groom' : 'Bride'} Family onboarded and linked to existing Gift Project user. They can sign in using their existing credentials.`
          : `${targetSide === 'groom' ? 'Groom' : 'Bride'} Family onboarded. When they register or sign in with ${cleanEmail} / ${cleanPhone}, their family workspace will be available.`,
      },
    });
  })
);

function requireEventOwnerOnly(req: Request) {
  if (
    req.user?.userType !== 'bride_family' &&
    req.user?.userType !== 'groom_family' &&
    req.user?.userType !== 'host_family'
  ) {
    throw new AppError(403, 'Personal lifetime gift history is accessible to the Event Owner only.', 'FORBIDDEN');
  }
}

router.get(
  '/lifetime/gifts-given',
  asyncHandler(async (req: Request, res: Response) => {
    requireEventOwnerOnly(req);
    const allItems = await fetchVerifiedGiftsGiven(req.user!.id);
    const year = req.query.year ? Number(req.query.year) : undefined;
    const category = req.query.category ? String(req.query.category).toLowerCase() : undefined;
    const eventId = req.query.eventId ? String(req.query.eventId) : undefined;
    const status = req.query.status ? String(req.query.status).toLowerCase() : undefined;

    const filtered = allItems.filter((item) => {
      if (year && new Date(item.transactedAt).getFullYear() !== year) return false;
      if (category && category !== 'all' && String(item.category).toLowerCase() !== category) return false;
      if (eventId && eventId !== 'all' && String(item.event?._id || '') !== eventId) return false;
      if (status && status !== 'all' && String(item.status).toLowerCase() !== status) return false;
      return true;
    });

    const confirmed = filtered.filter((i) => (i.status === 'completed' || i.status === 'paid') && i.refundStatus !== 'refunded');
    res.json({
      success: true,
      data: {
        items: filtered,
        summary: {
          totalMonetary: confirmed.reduce((s, i) => s + (i.isPhysicalGift ? 0 : i.amount), 0),
          confirmedCount: confirmed.length,
          nonMonetaryCount: confirmed.filter((i) => i.isPhysicalGift).length,
          pendingCount: filtered.filter((i) => i.status === 'pending').length,
          failedOrRefundedCount: filtered.filter((i) => i.status === 'failed' || i.refundStatus === 'refunded').length,
        },
      },
    });
  })
);

router.get(
  '/lifetime/gifts-received',
  asyncHandler(async (req: Request, res: Response) => {
    requireEventOwnerOnly(req);
    const allItems = await fetchGiftsReceived(req.user!.id);
    const year = req.query.year ? Number(req.query.year) : undefined;
    const category = req.query.category ? String(req.query.category).toLowerCase() : undefined;
    const eventId = req.query.eventId ? String(req.query.eventId) : undefined;
    const status = req.query.status ? String(req.query.status).toLowerCase() : undefined;

    const filtered = allItems.filter((item) => {
      if (year && new Date(item.transactedAt).getFullYear() !== year) return false;
      if (category && category !== 'all' && String(item.category).toLowerCase() !== category) return false;
      if (eventId && eventId !== 'all' && String(item.event?._id || '') !== eventId) return false;
      if (status && status !== 'all' && String(item.status).toLowerCase() !== status) return false;
      return true;
    });

    const confirmed = filtered.filter((i) => (i.status === 'completed' || i.status === 'paid') && i.refundStatus !== 'refunded');
    res.json({
      success: true,
      data: {
        items: filtered,
        summary: {
          totalMonetary: confirmed.reduce((s, i) => s + (i.isPhysicalGift ? 0 : i.amount), 0),
          confirmedCount: confirmed.length,
          nonMonetaryCount: confirmed.filter((i) => i.isPhysicalGift).length,
          pendingCount: filtered.filter((i) => i.status === 'pending').length,
          failedOrRefundedCount: filtered.filter((i) => i.status === 'failed' || i.refundStatus === 'refunded').length,
        },
      },
    });
  })
);

router.get(
  '/lifetime/relationships',
  asyncHandler(async (req: Request, res: Response) => {
    requireEventOwnerOnly(req);
    const [given, received] = await Promise.all([
      fetchVerifiedGiftsGiven(req.user!.id),
      fetchGiftsReceived(req.user!.id),
    ]);

    const year = req.query.year ? Number(req.query.year) : undefined;
    const category = req.query.category ? String(req.query.category).toLowerCase() : undefined;
    const eventId = req.query.eventId ? String(req.query.eventId) : undefined;
    const search = req.query.search ? String(req.query.search).trim().toLowerCase() : '';

    const matchesFilter = (entry: { transactedAt: Date; category: string; event: Record<string, unknown> | null }) => {
      if (year && new Date(entry.transactedAt).getFullYear() !== year) return false;
      if (category && category !== 'all' && String(entry.category).toLowerCase() !== category) return false;
      if (eventId && eventId !== 'all' && String(entry.event?._id || '') !== eventId) return false;
      return true;
    };

    const map = new Map<
      string,
      {
        personUserId: string;
        personName: string;
        totalGivenMonetary: number;
        totalReceivedMonetary: number;
        givenCount: number;
        receivedCount: number;
        eventIds: Set<string>;
        transactions: Array<Record<string, unknown>>;
      }
    >();

    const ensure = (uid: string, name: string) => {
      if (!map.has(uid)) {
        map.set(uid, {
          personUserId: uid,
          personName: name || 'Member',
          totalGivenMonetary: 0,
          totalReceivedMonetary: 0,
          givenCount: 0,
          receivedCount: 0,
          eventIds: new Set<string>(),
          transactions: [],
        });
      }
      return map.get(uid)!;
    };

    for (const g of given.filter(matchesFilter)) {
      if (!g.counterpartyUserId) continue;
      const entry = ensure(g.counterpartyUserId, g.counterpartyName || 'Host');
      const ok = (g.status === 'completed' || g.status === 'paid') && g.refundStatus !== 'refunded';
      if (ok) {
        entry.totalGivenMonetary += g.isPhysicalGift ? 0 : g.amount;
        entry.givenCount += 1;
      }
      const evId = g.event?._id ? String(g.event._id) : '';
      if (evId) entry.eventIds.add(evId);
      entry.transactions.push({ ...g, direction: 'given' });
    }

    for (const r of received.filter(matchesFilter)) {
      if (!r.counterpartyUserId) continue;
      const entry = ensure(r.counterpartyUserId, r.counterpartyName || 'Contributor');
      const ok = (r.status === 'completed' || r.status === 'paid') && r.refundStatus !== 'refunded';
      if (ok) {
        entry.totalReceivedMonetary += r.isPhysicalGift ? 0 : r.amount;
        entry.receivedCount += 1;
      }
      const evId = r.event?._id ? String(r.event._id) : '';
      if (evId) entry.eventIds.add(evId);
      entry.transactions.push({ ...r, direction: 'received' });
    }

    const result = Array.from(map.values())
      .map((item) => ({
        personUserId: item.personUserId,
        personName: item.personName,
        totalGivenMonetary: item.totalGivenMonetary,
        totalReceivedMonetary: item.totalReceivedMonetary,
        givenCount: item.givenCount,
        receivedCount: item.receivedCount,
        eventCount: item.eventIds.size,
        transactions: item.transactions,
      }))
      .filter((item) => !search || item.personName.toLowerCase().includes(search));

    res.json({ success: true, data: result });
  })
);

export default router;
