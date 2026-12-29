import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { optionalAuthenticate } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import {
  BrideFamily,
  CollectionQr,
  EventReferral,
  EventType,
  GiftCategory,
  GiftContribution,
  GiftRegistry,
  GoldGift,
  GoldRate,
  GroomFamily,
  Guest,
  HostFamily,
  Invitation,
  InvitationRecipient,
  MoiTransaction,
  Organizer,
  PaymentTransaction,
  TravelContribution,
  TravelGoal,
  Wedding,
} from '../models/index.js';
import { upsertContributorFromContribution } from '../services/contributor.service.js';
import { getOrCreateActiveCollectionQr } from '../services/collectionQr.service.js';
import { computePreviousGiftRelationshipForInvitation } from '../services/giftRelationship.service.js';
import { recalculateGiftRegistryTotal } from '../services/gifts.service.js';
import { notifyAndBroadcastVerifiedContribution } from '../services/realtime.service.js';
import { recalculateTravelGoalConfirmedBalance } from '../services/travel.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { p } from '../utils/params.js';

const router = Router();

const publicContributionSchema = z.object({
  contributorName: z.string().trim().min(2).max(120),
  contributorPhone: z.string().trim().min(7).max(20).optional(),
  contributorEmail: z.string().trim().email().optional(),
  familyGroupName: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  contributionType: z.enum(['money_moi', 'product_gift', 'gold_gift', 'travel_gift']),
  metalType: z.enum(['gold', 'silver']).optional(),
  amount: z.coerce.number().positive(),
  targetRecordId: z.string().optional(),
  idempotencyKey: z.string().trim().min(6).max(120).optional(),
  notes: z.string().trim().max(300).optional(),
});

const verifyPaymentSchema = z.object({
  providerOrderId: z.string().trim().min(3),
  providerPaymentId: z.string().trim().min(3),
  providerSignature: z.string().trim().min(10),
});

function extractSlugOrToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/(?:invite|greet)\/([^/?#]+)/i);
  if (match && match[1]) {
    return decodeURIComponent(match[1]);
  }
  return trimmed;
}

// Validate QR code or invitation link/slug
router.post(
  '/qr/validate',
  asyncHandler(async (req: Request, res: Response) => {
    const rawInput = String(req.body?.qrInput || req.body?.slug || '');
    const candidate = extractSlugOrToken(rawInput);
    if (!candidate) {
      throw new AppError(400, 'Please provide a valid QR code or invitation link', 'INVALID_QR_INPUT');
    }

    let qr = await CollectionQr.findOne({
      $or: [{ publicSlug: candidate }, { qrTokenId: candidate }, { qrCodeId: candidate }],
    }).lean();
    let resolvedVia: 'collection_qr' | 'invitation' | 'referral' = 'collection_qr';

    if (!qr) {
      const inv = await Invitation.findOne({ $or: [{ shareSlug: candidate }, { opaqueToken: candidate }] }).lean();
      if (inv) {
        if (inv.status === 'revoked') {
          throw new AppError(410, 'This invitation has been revoked by the family.', 'INVITATION_REVOKED');
        }
        resolvedVia = 'invitation';
        qr =
          (inv.familySide !== 'both'
            ? await CollectionQr.findOne({ weddingId: inv.weddingId, familySide: inv.familySide, status: 'active' }).lean()
            : await CollectionQr.findOne({ weddingId: inv.weddingId, status: 'active' }).lean());
      }
    }

    if (!qr) {
      const refDoc = await EventReferral.findOne({ referralCode: candidate.toUpperCase(), status: 'active' }).lean();
      if (refDoc) {
        resolvedVia = 'referral';
        qr = await CollectionQr.findOne({ weddingId: refDoc.weddingId, familySide: refDoc.familySide, status: 'active' }).lean();
      }
    }

    if (!qr) {
      throw new AppError(404, 'Invalid QR code. No matching event invitation was found.', 'INVALID_QR');
    }
    if (qr.status !== 'active') {
      throw new AppError(410, 'This QR code has been blocked or replaced by the family.', 'BLOCKED_QR');
    }

    const wedding = await Wedding.findById(qr.weddingId)
      .select('weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue status')
      .lean();

    if (!wedding) {
      throw new AppError(404, 'Associated event was not found', 'EVENT_NOT_FOUND');
    }

    res.json({
      success: true,
      data: {
        publicSlug: qr.publicSlug,
        qrCodeId: qr.qrCodeId,
        familySide: qr.familySide,
        resolvedVia,
        event: wedding,
      },
    });
  })
);

// Public event greeting page resolved via reusable family CollectionQr slug or qrTokenId
router.get(
  '/events/:slug',
  optionalAuthenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const slug = p(req.params.slug).trim();
    if (!slug || slug.length < 2 || slug.length > 160 || /[\s<>"'`\\]/.test(slug) || /^https?:\/\//i.test(slug)) {
      throw new AppError(400, 'Invalid or malformed invitation code or link.', 'INVALID_INVITATION_INPUT');
    }
    const refParam = typeof req.query.ref === 'string' ? req.query.ref.trim().toUpperCase() : '';

    let qr = await CollectionQr.findOne({
      $or: [{ publicSlug: slug }, { qrTokenId: slug }, { qrCodeId: slug }],
    }).lean();

    let resolvedInvitation: Record<string, unknown> | null = null;
    let resolvedReferral: Record<string, unknown> | null = null;
    let resolvedRecipient: Record<string, unknown> | null = null;

    let resolvedVia: 'collection_qr' | 'invitation' | 'referral' = 'collection_qr';

    const resolveOrCreateQrForPublishedWedding = async (
      weddingId: string,
      preferredSide?: 'bride' | 'groom' | 'host'
    ) => {
      const w = await Wedding.findById(weddingId)
        .select('status hostFamilyId brideFamilyId groomFamilyId')
        .lean();
      if (!w) return null;
      const wStatus = String(w.status || '');
      if (wStatus === 'pending_approval' || wStatus === 'draft' || wStatus === 'rejected') {
        throw new AppError(403, 'This event invitation has not been published yet', 'INVITATION_NOT_PUBLISHED');
      }
      if (wStatus === 'cancelled') {
        throw new AppError(410, 'This event has been cancelled', 'INVITATION_UNAVAILABLE');
      }
      const side: 'bride' | 'groom' | 'host' =
        preferredSide ||
        (w.hostFamilyId ? 'host' : w.brideFamilyId ? 'bride' : 'groom');
      const existing = await CollectionQr.findOne({ weddingId: w._id, familySide: side, status: 'active' }).lean();
      if (existing) return existing;
      const famId =
        side === 'host'
          ? w.hostFamilyId
          : side === 'bride'
            ? w.brideFamilyId
            : w.groomFamilyId;
      if (!famId) return null;
      const created = await getOrCreateActiveCollectionQr({
        weddingId: String(w._id),
        familyId: String(famId),
        familySide: side,
      });
      return created as unknown as typeof qr;
    };

    if (!qr) {
      const recipient = await InvitationRecipient.findOne({ publicToken: slug }).lean();
      if (recipient) {
        if (recipient.invitationStatus === 'revoked') {
          throw new AppError(410, 'This invitation has been revoked by the family', 'INVITATION_REVOKED');
        }
        resolvedVia = 'invitation';
        resolvedRecipient = {
          displayName: recipient.displayName,
          rsvpStatus: recipient.rsvpStatus,
        };
        if (!recipient.viewedAt) {
          await InvitationRecipient.updateOne({ _id: recipient._id }, { $set: { viewedAt: new Date() } });
        }
        qr = await CollectionQr.findOne({ weddingId: recipient.weddingId, familySide: recipient.familySide, status: 'active' }).lean();
        if (!qr) {
          qr = await resolveOrCreateQrForPublishedWedding(String(recipient.weddingId), recipient.familySide);
        }
      }
    }

    if (!qr) {
      const inv = await Invitation.findOne({
        $or: [{ shareSlug: slug }, { opaqueToken: slug }],
      }).lean();
      if (inv) {
        if (inv.status === 'revoked') {
          throw new AppError(410, 'This invitation has been revoked by the family', 'INVITATION_REVOKED');
        }
        resolvedVia = 'invitation';
        resolvedInvitation = inv as unknown as Record<string, unknown>;
        await Invitation.updateOne({ _id: inv._id }, { $inc: { viewCount: 1 } });
        qr =
          inv.familySide !== 'both'
            ? await CollectionQr.findOne({ weddingId: inv.weddingId, familySide: inv.familySide, status: 'active' }).lean()
            : await CollectionQr.findOne({ weddingId: inv.weddingId, status: 'active' }).lean();
        if (!qr) {
          const preferred = inv.familySide !== 'both' ? inv.familySide : undefined;
          qr = await resolveOrCreateQrForPublishedWedding(String(inv.weddingId), preferred);
        }
      }
    }

    if (!qr) {
      const refDoc = await EventReferral.findOne({ referralCode: slug.toUpperCase() }).lean();
      if (refDoc) {
        if (refDoc.status !== 'active') {
          throw new AppError(410, 'This invitation link has expired or been revoked by the family.', 'INVITATION_REVOKED');
        }
        resolvedVia = 'referral';
        resolvedReferral = refDoc as unknown as Record<string, unknown>;
        await EventReferral.updateOne({ _id: refDoc._id }, { $inc: { clickCount: 1, uniqueVisitorCount: 1 } });
        qr = await CollectionQr.findOne({ weddingId: refDoc.weddingId, familySide: refDoc.familySide, status: 'active' }).lean();
        if (!qr && refDoc.familyId) {
          const created = await getOrCreateActiveCollectionQr({
            weddingId: String(refDoc.weddingId),
            familyId: String(refDoc.familyId),
            familySide: refDoc.familySide,
          });
          qr = created as unknown as typeof qr;
        } else if (!qr) {
          qr = await resolveOrCreateQrForPublishedWedding(String(refDoc.weddingId), refDoc.familySide);
        }
      }
    } else if (refParam) {
      const refDoc = await EventReferral.findOne({ referralCode: refParam, status: 'active' }).lean();
      if (refDoc) {
        resolvedVia = 'referral';
        resolvedReferral = refDoc as unknown as Record<string, unknown>;
        await EventReferral.updateOne({ _id: refDoc._id }, { $inc: { clickCount: 1, uniqueVisitorCount: 1 } });
      }
    }

    if (!qr) {
      const weddingMatch = await Wedding.findOne({
        isArchived: false,
        $or: [
          { weddingCode: slug.toUpperCase() },
          ...(mongoose.Types.ObjectId.isValid(slug) ? [{ _id: new mongoose.Types.ObjectId(slug) }] : []),
        ],
      })
        .select('_id')
        .lean();
      if (weddingMatch) {
        qr = await resolveOrCreateQrForPublishedWedding(String(weddingMatch._id));
      }
    }

    if (!qr) {
      const orgMatch = await Organizer.findOne({ referralCode: slug.toUpperCase(), isActive: true })
        .select('referralCode fullName')
        .lean();
      if (orgMatch) {
        throw new AppError(
          404,
          `Code ${orgMatch.referralCode} is an Event Organizer referral code (${orgMatch.fullName}), not an event invitation link. Use it when registering a new event.`,
          'ORGANIZER_REFERRAL_CODE'
        );
      }
      throw new AppError(404, 'Event greeting page not found', 'PUBLIC_QR_NOT_FOUND');
    }
    if (qr.status !== 'active') {
      throw new AppError(410, 'This collection QR has been blocked or replaced', 'PUBLIC_QR_INACTIVE');
    }

    // Increment reusable QR scan count — never reject simply because it was scanned previously
    await CollectionQr.updateOne({ _id: qr._id }, { $inc: { scanCount: 1 }, $set: { lastScannedAt: new Date() } });

    const [wedding, family, gifts, travelGoals, goldRates, giftCategories] = await Promise.all([
      Wedding.findById(qr.weddingId)
        .select('weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName dynamicProfile greetingConfig eventPhotos weddingDate weddingTime venue address district state status collectionStatus createdBy')
        .lean(),
      qr.familySide === 'groom'
        ? GroomFamily.findById(qr.familyId).select('familyHeadName city state userId').lean()
        : qr.familySide === 'host'
          ? HostFamily.findById(qr.familyId).select('familyHeadName city state userId').lean()
          : BrideFamily.findById(qr.familyId).select('familyHeadName city state userId').lean(),
      GiftRegistry.find({ weddingId: qr.weddingId, familySide: qr.familySide, isActive: true })
        .populate('productId', 'name imageUrl description')
        .select('registryCode targetAmount confirmedAmount sponsorshipType fulfillmentStatus')
        .lean(),
      TravelGoal.find({ weddingId: qr.weddingId, familySide: { $in: [qr.familySide, 'both'] } })
        .select('goalCode title destination targetAmount confirmedEligibleAmount groupSponsorshipName bookingStatus')
        .lean(),
      GoldRate.find({ isActive: true }).select('purity ratePerGram ratePerSovereign source effectiveAt').lean(),
      GiftCategory.find({ isActive: true }).select('code name description').lean(),
    ]);

    if (!wedding) {
      throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }
    const weddingStatus = String(wedding.status || '');
    if (['pending_approval', 'draft', 'rejected'].includes(weddingStatus)) {
      throw new AppError(403, 'This event invitation has not been published yet', 'INVITATION_NOT_PUBLISHED');
    }
    if (weddingStatus === 'cancelled') {
      throw new AppError(410, 'This event has been cancelled', 'INVITATION_UNAVAILABLE');
    }

    const eventType = await EventType.findOne({ code: wedding.eventTypeCode }).lean();

    let previousGiftRelationship = null;
    if (req.user?.id) {
      res.setHeader('Cache-Control', 'private, no-store');
      previousGiftRelationship = await computePreviousGiftRelationshipForInvitation(
        req.user.id,
        wedding as unknown as Record<string, unknown>,
        family?.userId ? String(family.userId) : undefined,
        family?.familyHeadName
      );
    }

    res.json({
      success: true,
      data: {
        resolvedVia,
        qr: {
          qrCodeId: qr.qrCodeId,
          publicSlug: qr.publicSlug,
          familySide: qr.familySide,
        },
        familyTheme:
          qr.familySide === 'groom'
            ? { accent: 'emerald', primary: '#065F46', secondary: '#D4AF37', label: 'Groom Family' }
            : qr.familySide === 'bride'
              ? { accent: 'burgundy', primary: '#780B2C', secondary: '#D4AF37', label: 'Bride Family' }
              : { accent: 'royal_burgundy', primary: '#780B2C', secondary: '#D4AF37', label: 'Host Family' },
        invitation: resolvedInvitation
          ? {
              _id: resolvedInvitation._id,
              title: resolvedInvitation.title,
              eventMessage: resolvedInvitation.eventMessage,
              targetName: resolvedInvitation.targetName || resolvedRecipient?.displayName,
              accessMode: resolvedInvitation.accessMode,
            }
          : resolvedRecipient
            ? {
                title: 'Personal Event Invitation',
                targetName: resolvedRecipient.displayName,
                rsvpStatus: resolvedRecipient.rsvpStatus,
              }
            : null,
        referringMember: resolvedReferral
          ? {
              referralCode: resolvedReferral.referralCode,
              memberName: resolvedReferral.referringMemberName || 'Family Representative',
              familySide: resolvedReferral.familySide,
            }
          : null,
        event: wedding,
        eventType: eventType
          ? {
              code: eventType.code,
              name: eventType.name,
              structure: eventType.structure,
              collectionConfig: eventType.collectionConfig,
              enabledGiftCategories: eventType.enabledGiftCategories,
              greetingTemplate: eventType.greetingTemplate,
            }
          : null,
        invitingFamily: family
          ? {
              _id: family._id,
              familyHeadName: family.familyHeadName,
              city: family.city,
              state: family.state,
            }
          : null,
        giftCategories,
        giftPlans: gifts,
        travelPlans: travelGoals,
        goldRates,
        ...(previousGiftRelationship ? { previousGiftRelationship } : {}),
      },
    });
  })
);

// Public / authenticated digital contribution initiation (never marks payment completed without backend/webhook verification)
router.post(
  '/events/:slug/contribute',
  optionalAuthenticate,
  validateSchema(publicContributionSchema),
  asyncHandler(async (req: Request, res: Response) => {
    if (req.user?.isDemo) {
      throw new AppError(403, 'Live financial transactions are disabled for Demo Login sessions.', 'DEMO_PAYMENT_DISABLED');
    }

    const slug = p(req.params.slug);
    const qr = await CollectionQr.findOne({
      $or: [{ publicSlug: slug }, { qrTokenId: slug }],
      status: 'active',
    }).lean();

    if (!qr) {
      throw new AppError(404, 'Active collection QR not found', 'PUBLIC_QR_NOT_ACTIVE');
    }

    const body = req.body;
    const idempotencyKey = body.idempotencyKey || `ORD-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

    const existingPayment = await PaymentTransaction.findOne({ providerOrderId: idempotencyKey }).lean();
    if (existingPayment) {
      res.json({ success: true, data: existingPayment, deduplicated: true });
      return;
    }

    // Validate plan & prevent overfunding
    if (body.contributionType === 'product_gift' && body.targetRecordId) {
      const registry = await GiftRegistry.findOne({ _id: body.targetRecordId, weddingId: qr.weddingId, isActive: true }).lean();
      if (!registry) {
        throw new AppError(404, 'Selected gift plan not found or inactive', 'GIFT_PLAN_NOT_FOUND');
      }
      const remaining = Math.max(0, registry.targetAmount - registry.confirmedAmount);
      if (remaining > 0 && body.amount > remaining) {
        throw new AppError(400, `Contribution exceeds remaining gift plan balance of ₹${remaining}`, 'OVERFUNDING_NOT_ALLOWED');
      }
    }

    if (body.contributionType === 'travel_gift' && body.targetRecordId) {
      const goal = await TravelGoal.findOne({ _id: body.targetRecordId, weddingId: qr.weddingId }).lean();
      if (!goal) {
        throw new AppError(404, 'Selected travel plan not found', 'TRAVEL_PLAN_NOT_FOUND');
      }
      const remaining = Math.max(0, goal.targetAmount - goal.confirmedEligibleAmount);
      if (remaining > 0 && body.amount > remaining) {
        throw new AppError(400, `Contribution exceeds remaining travel goal balance of ₹${remaining}`, 'OVERFUNDING_NOT_ALLOWED');
      }
    }

    const contributor = await upsertContributorFromContribution({
      weddingId: qr.weddingId,
      familySide: qr.familySide,
      familyId: qr.familyId,
      fullName: body.contributorName,
      phone: body.contributorPhone,
      email: body.contributorEmail || req.user?.email,
      familyGroupName: body.familyGroupName,
      city: body.city,
      contributionType: body.contributionType,
      amount: body.amount,
    });

    const env = getEnv();
    const gatewayConfigured = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
    let providerOrderId = idempotencyKey;

    if (env.PAYMENT_PROVIDER === 'razorpay' && gatewayConfigured) {
      const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const orderResp = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(body.amount * 100),
          currency: 'INR',
          receipt: idempotencyKey.slice(0, 40),
          notes: {
            weddingId: String(qr.weddingId),
            familySide: qr.familySide,
            contributionType: body.contributionType,
          },
        }),
      });
      if (!orderResp.ok) {
        throw new AppError(502, 'Unable to initialize payment gateway order', 'PAYMENT_GATEWAY_ORDER_FAILED');
      }
      const orderData = (await orderResp.json()) as { id: string };
      providerOrderId = orderData.id;
    }

    let sourceModule: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' = 'moi_transaction';
    let sourceRecordId: unknown;
    let txRef = `MOI-PUB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    if (body.contributionType === 'product_gift' && body.targetRecordId) {
      sourceModule = 'gift_contribution';
      txRef = `GFT-PUB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const giftContrib = await GiftContribution.create({
        contributionCode: txRef,
        registryId: body.targetRecordId,
        weddingId: qr.weddingId,
        familySide: qr.familySide,
        contributorUserId: req.user?.id,
        claimStatus: req.user?.id ? 'verified' : 'unclaimed',
        contributorName: body.contributorName,
        contributorPhone: body.contributorPhone,
        contributorEmail: body.contributorEmail || req.user?.email,
        amount: body.amount,
        sponsorshipMode: 'partial',
        paymentMethod: 'qr_payment',
        providerReference: providerOrderId,
        status: 'pending',
        message: body.notes,
      });
      sourceRecordId = giftContrib._id;
    } else if (body.contributionType === 'travel_gift' && body.targetRecordId) {
      sourceModule = 'travel_contribution';
      txRef = `TRV-PUB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const travelContrib = await TravelContribution.create({
        contributionCode: txRef,
        travelGoalId: body.targetRecordId,
        weddingId: qr.weddingId,
        familySide: qr.familySide,
        contributorUserId: req.user?.id,
        claimStatus: req.user?.id ? 'verified' : 'unclaimed',
        contributorName: body.contributorName,
        contributorPhone: body.contributorPhone,
        contributorEmail: body.contributorEmail || req.user?.email,
        amount: body.amount,
        paymentMethod: 'qr_payment',
        providerReference: providerOrderId,
        status: 'pending',
        isConfirmed: false,
        message: body.notes,
      });
      sourceRecordId = travelContrib._id;
    } else {
      const moiTx = await MoiTransaction.create({
        transactionId: txRef,
        weddingId: qr.weddingId,
        familySide: qr.familySide,
        familyId: qr.familyId,
        contributorUserId: req.user?.id,
        claimStatus: req.user?.id ? 'verified' : 'unclaimed',
        contributorName: body.contributorName,
        contributorPhone: body.contributorPhone,
        contributorCity: body.city,
        amount: body.amount,
        currency: 'INR',
        category: 'qr',
        paymentMethod: 'qr_payment',
        providerName: env.PAYMENT_PROVIDER,
        providerReference: providerOrderId,
        transactionStatus: 'pending',
        recordedBy: req.user?.id,
        notes: body.notes,
      });
      sourceRecordId = moiTx._id;

      if (body.contributionType === 'gold_gift') {
        const metalType = body.metalType || 'gold';
        const activeRate = await GoldRate.findOne({ isActive: true }).sort({ effectiveAt: -1 }).lean();
        const ratePerGram = activeRate?.ratePerGram || 0;
        const estimatedWeightGrams = ratePerGram > 0 ? Math.round((body.amount / ratePerGram) * 1000) / 1000 : undefined;
        await GoldGift.create({
          giftCode: `GLD-PUB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
          weddingId: qr.weddingId,
          familySide: qr.familySide,
          familyId: qr.familyId,
          contributorId: contributor._id,
          contributorUserId: req.user?.id,
          claimStatus: req.user?.id ? 'verified' : 'unclaimed',
          moiTransactionId: moiTx._id,
          donorName: body.contributorName,
          donorPhone: body.contributorPhone,
          giftMode: 'monetary',
          metalType,
          itemName: `${metalType === 'silver' ? 'Silver' : 'Gold'} Gift Sponsorship`,
          purity: activeRate?.purity || '22k',
          contributionAmount: body.amount,
          ratePerGramUsed: ratePerGram || undefined,
          rateSource: activeRate?.source,
          rateTimestamp: activeRate?.effectiveAt,
          estimatedWeightGrams,
          status: 'pledged',
          notes: body.notes,
          recordedBy: req.user?.id,
        });
      }
    }

    const paymentTx = await PaymentTransaction.create({
      paymentCode: `PAY-${Date.now().toString(36).toUpperCase()}`,
      weddingId: qr.weddingId,
      familySide: qr.familySide,
      sourceModule,
      sourceRecordId,
      provider: env.PAYMENT_PROVIDER,
      providerOrderId,
      grossAmount: body.amount,
      netAmount: body.amount,
      currency: 'INR',
      status: 'pending',
      webhookVerified: false,
    });

    res.status(201).json({
      success: true,
      data: {
        transactionId: txRef,
        paymentCode: paymentTx.paymentCode,
        providerOrderId,
        providerKeyId: gatewayConfigured ? env.RAZORPAY_KEY_ID : null,
        amountInPaise: Math.round(body.amount * 100),
        currency: 'INR',
        gatewayConfigured,
        status: 'pending',
        contributorId: String(contributor._id),
      },
    });
  })
);

// Verify payment signature via Razorpay checkout callback
router.post(
  '/events/:slug/verify-payment',
  optionalAuthenticate,
  validateSchema(verifyPaymentSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const env = getEnv();
    if (!env.RAZORPAY_KEY_SECRET) {
      throw new AppError(503, 'Payment gateway verification secret is not configured', 'GATEWAY_UNCONFIGURED');
    }

    const { providerOrderId, providerPaymentId, providerSignature } = req.body;
    const expectedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${providerOrderId}|${providerPaymentId}`)
      .digest('hex');

    if (expectedSignature !== providerSignature) {
      throw new AppError(400, 'Invalid payment signature', 'INVALID_PAYMENT_SIGNATURE');
    }

    const payment = await PaymentTransaction.findOne({ providerOrderId });
    if (!payment) {
      throw new AppError(404, 'Payment order not found', 'PAYMENT_ORDER_NOT_FOUND');
    }

    if (payment.status === 'completed') {
      res.json({ success: true, data: payment, deduplicated: true });
      return;
    }

    payment.providerPaymentId = providerPaymentId;
    payment.providerSignature = providerSignature;
    payment.webhookVerified = true;
    payment.status = 'completed';
    payment.verifiedAt = new Date();
    await payment.save();

    if (payment.sourceRecordId) {
      let txRef = payment.paymentCode;
      let contributorUid: string | undefined;
      let contributorDisplayName: string | undefined;

      if (payment.sourceModule === 'moi_transaction') {
        const moi = await MoiTransaction.findByIdAndUpdate(
          payment.sourceRecordId,
          { transactionStatus: 'completed', providerReference: providerPaymentId, paymentTransactionId: payment._id },
          { new: true }
        );
        if (moi) {
          txRef = moi.transactionId;
          contributorUid = moi.contributorUserId ? String(moi.contributorUserId) : undefined;
          contributorDisplayName = moi.contributorName;
        }
      } else if (payment.sourceModule === 'gift_contribution') {
        const gc = await GiftContribution.findByIdAndUpdate(
          payment.sourceRecordId,
          { status: 'completed', providerReference: providerPaymentId, paymentTransactionId: payment._id },
          { new: true }
        );
        if (gc?.registryId) {
          await recalculateGiftRegistryTotal(String(gc.registryId));
        }
        if (gc) {
          txRef = gc.contributionCode;
          contributorUid = gc.contributorUserId ? String(gc.contributorUserId) : undefined;
          contributorDisplayName = gc.contributorName;
        }
      } else if (payment.sourceModule === 'travel_contribution') {
        const tc = await TravelContribution.findByIdAndUpdate(
          payment.sourceRecordId,
          { status: 'completed', isConfirmed: true, providerReference: providerPaymentId, paymentTransactionId: payment._id },
          { new: true }
        );
        if (tc?.travelGoalId) {
          await recalculateTravelGoalConfirmedBalance(String(tc.travelGoalId));
        }
        if (tc) {
          txRef = tc.contributionCode;
          contributorUid = tc.contributorUserId ? String(tc.contributorUserId) : undefined;
          contributorDisplayName = tc.contributorName;
        }
      }

      await notifyAndBroadcastVerifiedContribution({
        weddingId: payment.weddingId ? String(payment.weddingId) : undefined,
        familySide: payment.familySide || undefined,
        sourceModule: payment.sourceModule,
        sourceRecordId: String(payment.sourceRecordId),
        amount: payment.grossAmount,
        transactionId: txRef,
        contributorUserId: contributorUid,
        contributorName: contributorDisplayName,
      });
    }

    res.json({ success: true, data: payment });
  })
);

// Canonical /events/:familySlug/:token alias
router.get(
  '/events/:familySlug/:token',
  optionalAuthenticate,
  (req: Request, res: Response, next) => {
    req.params.slug = req.params.token;
    next();
  }
);

// Public / Authenticated RSVP (Accept / Maybe / Decline — no payment required)
router.post(
  '/events/:slug/rsvp',
  optionalAuthenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const slug = p(req.params.slug);
    const rsvpStatus = String(req.body?.rsvpStatus || '').toLowerCase();
    if (!['accepted', 'maybe', 'declined'].includes(rsvpStatus)) {
      throw new AppError(400, 'RSVP status must be accepted, maybe, or declined', 'INVALID_RSVP');
    }
    const now = new Date();
    const recipient = await InvitationRecipient.findOneAndUpdate(
      { publicToken: slug, invitationStatus: { $ne: 'revoked' } },
      { $set: { rsvpStatus, rsvpRespondedAt: now } },
      { new: true }
    ).lean();

    if (req.user?.id) {
      const qr = await CollectionQr.findOne({ $or: [{ publicSlug: slug }, { qrTokenId: slug }] }).lean();
      const wid = recipient?.weddingId || qr?.weddingId;
      if (wid) {
        await Guest.findOneAndUpdate(
          { weddingId: wid, userId: req.user.id },
          { $set: { rsvpStatus, rsvpRespondedAt: now } }
        );
      }
    }

    res.json({ success: true, data: { rsvpStatus, rsvpRespondedAt: now, recipientName: recipient?.displayName } });
  })
);

export default router;
