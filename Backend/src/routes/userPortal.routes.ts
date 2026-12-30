import crypto from 'node:crypto';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { Router, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import {
  BrideFamily,
  CollectionQr,
  Contributor,
  EventOwnerAssignment,
  EventReferral,
  EventType,
  GiftContribution,
  GoldGift,
  GroomFamily,
  Guest,
  HostFamily,
  Invitation,
  InvitationRecipient,
  MoiTransaction,
  Notification,
  Organizer,
  PaymentTransaction,
  SettlementRecord,
  SettlementRequest,
  SystemSetting,
  TravelContribution,
  User,
  Wedding,
} from '../models/index.js';
import { recordAuditLog } from '../services/audit.service.js';
import { getOrCreateActiveCollectionQr } from '../services/collectionQr.service.js';
import {
  fetchGiftsReceived,
  fetchVerifiedGiftsGiven,
  getOwnedEventContexts,
} from '../services/giftRelationship.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { p } from '../utils/params.js';

const router = Router();
router.use(authenticate);

function getEventTimestamp(wedding: { weddingDate?: Date | string; weddingTime?: string }): number {
  const date = wedding.weddingDate ? new Date(wedding.weddingDate) : new Date(0);
  if (Number.isNaN(date.getTime())) return 0;
  return date.getTime();
}

function classifyAndSortEvents<T extends { weddingDate?: Date | string; weddingTime?: string; status?: string }>(events: T[]) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const tomorrowStart = todayStart + 86400000;
  const dayAfterStart = tomorrowStart + 86400000;

  const todayEvents: T[] = [];
  const tomorrowEvents: T[] = [];
  const laterUpcomingEvents: T[] = [];
  const completedEvents: T[] = [];
  const cancelledEvents: T[] = [];

  for (const ev of events) {
    const status = String(ev.status || '').toLowerCase();
    if (status === 'cancelled') {
      cancelledEvents.push(ev);
      continue;
    }
    const ts = getEventTimestamp(ev);
    const evDayStart = new Date(new Date(ts).getFullYear(), new Date(ts).getMonth(), new Date(ts).getDate()).getTime();
    if (status === 'completed' || (evDayStart < todayStart && status !== 'ongoing')) {
      completedEvents.push(ev);
    } else if (evDayStart === todayStart) {
      todayEvents.push(ev);
    } else if (evDayStart === tomorrowStart) {
      tomorrowEvents.push(ev);
    } else if (evDayStart >= dayAfterStart) {
      laterUpcomingEvents.push(ev);
    } else {
      todayEvents.push(ev);
    }
  }

  const asc = (a: T, b: T) => getEventTimestamp(a) - getEventTimestamp(b);
  const desc = (a: T, b: T) => getEventTimestamp(b) - getEventTimestamp(a);

  todayEvents.sort(asc);
  tomorrowEvents.sort(asc);
  laterUpcomingEvents.sort(asc);
  completedEvents.sort(desc);
  cancelledEvents.sort(desc);

  return {
    todayEvents,
    tomorrowEvents,
    upcomingEvents: [...todayEvents, ...tomorrowEvents, ...laterUpcomingEvents],
    completedEvents,
    cancelledEvents,
  };
}

interface UnifiedContributionItem {
  _id: string;
  sourceModule: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' | 'gold_gift';
  transactionId: string;
  category: string;
  amount: number;
  isPhysicalGift: boolean;
  estimatedValue?: number;
  currency: string;
  paymentMethod: string;
  status: string;
  familySide: string;
  familyId?: string;
  familyName?: string;
  event: Record<string, unknown> | null;
  transactedAt: Date;
  notes?: string;
  giftDetails?: string;
}

async function fetchUserContributions(userId: string) {
  const user = await User.findById(userId).lean();
  const phone = user?.phone;
  const email = user?.email;

  const [moiTxs, giftTxs, travelTxs, goldTxs] = await Promise.all([
    MoiTransaction.find({
      $or: [
        { recordedBy: userId },
        ...(phone ? [{ contributorPhone: phone }] : []),
      ],
    })
      .populate('weddingId', 'weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue brideFamilyId groomFamilyId hostFamilyId')
      .sort({ transactedAt: -1, createdAt: -1 })
      .lean(),
    GiftContribution.find({
      $or: [
        ...(phone ? [{ contributorPhone: phone }] : []),
        ...(email ? [{ contributorEmail: email }] : []),
      ],
    })
      .populate('weddingId', 'weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue brideFamilyId groomFamilyId hostFamilyId')
      .populate('registryId', 'registryCode sponsorshipType')
      .sort({ contributedAt: -1, createdAt: -1 })
      .lean(),
    TravelContribution.find({
      $or: [
        ...(phone ? [{ contributorPhone: phone }] : []),
        ...(email ? [{ contributorEmail: email }] : []),
      ],
    })
      .populate('weddingId', 'weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue brideFamilyId groomFamilyId hostFamilyId')
      .populate('travelGoalId', 'goalCode title destination')
      .sort({ contributedAt: -1, createdAt: -1 })
      .lean(),
    GoldGift.find({
      $or: [
        { recordedBy: userId },
        ...(phone ? [{ donorPhone: phone }] : []),
      ],
    })
      .populate('weddingId', 'weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue brideFamilyId groomFamilyId hostFamilyId')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const brideIds = new Set<string>();
  const groomIds = new Set<string>();
  const hostIds = new Set<string>();

  const collectFamilyIds = (w: Record<string, unknown> | null) => {
    if (!w) return;
    if (w.brideFamilyId) brideIds.add(String(w.brideFamilyId));
    if (w.groomFamilyId) groomIds.add(String(w.groomFamilyId));
    if (w.hostFamilyId) hostIds.add(String(w.hostFamilyId));
  };

  for (const t of moiTxs) collectFamilyIds(t.weddingId as unknown as Record<string, unknown>);
  for (const t of giftTxs) collectFamilyIds(t.weddingId as unknown as Record<string, unknown>);
  for (const t of travelTxs) collectFamilyIds(t.weddingId as unknown as Record<string, unknown>);
  for (const t of goldTxs) collectFamilyIds(t.weddingId as unknown as Record<string, unknown>);

  const [brides, grooms, hosts] = await Promise.all([
    brideIds.size ? BrideFamily.find({ _id: { $in: Array.from(brideIds) } }).select('familyHeadName city').lean() : [],
    groomIds.size ? GroomFamily.find({ _id: { $in: Array.from(groomIds) } }).select('familyHeadName city').lean() : [],
    hostIds.size ? HostFamily.find({ _id: { $in: Array.from(hostIds) } }).select('familyHeadName city').lean() : [],
  ]);

  const familyNameMap = new Map<string, string>();
  for (const f of brides) familyNameMap.set(String(f._id), f.familyHeadName);
  for (const f of grooms) familyNameMap.set(String(f._id), f.familyHeadName);
  for (const f of hosts) familyNameMap.set(String(f._id), f.familyHeadName);

  const resolveFamily = (w: Record<string, unknown> | null, side: string) => {
    if (!w) return { familyId: undefined, familyName: undefined };
    const fid =
      side === 'groom'
        ? w.groomFamilyId
        : side === 'host'
          ? w.hostFamilyId
          : w.brideFamilyId;
    const idStr = fid ? String(fid) : undefined;
    return {
      familyId: idStr,
      familyName: idStr ? familyNameMap.get(idStr) : undefined,
    };
  };

  const items: UnifiedContributionItem[] = [];

  for (const tx of moiTxs) {
    const w = (tx.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveFamily(w, tx.familySide);
    items.push({
      _id: String(tx._id),
      sourceModule: 'moi_transaction',
      transactionId: tx.transactionId,
      category: 'money_moi',
      amount: tx.amount,
      isPhysicalGift: false,
      currency: tx.currency || 'INR',
      paymentMethod: tx.paymentMethod,
      status: tx.transactionStatus,
      familySide: tx.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      event: w,
      transactedAt: tx.transactedAt || tx.createdAt,
      notes: tx.notes,
    });
  }

  for (const gc of giftTxs) {
    const w = (gc.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveFamily(w, gc.familySide);
    items.push({
      _id: String(gc._id),
      sourceModule: 'gift_contribution',
      transactionId: gc.contributionCode,
      category: 'product_gift',
      amount: gc.amount,
      isPhysicalGift: false,
      currency: 'INR',
      paymentMethod: gc.paymentMethod,
      status: gc.status,
      familySide: gc.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      event: w,
      transactedAt: gc.contributedAt || gc.createdAt,
      notes: gc.message,
    });
  }

  for (const tc of travelTxs) {
    const w = (tc.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveFamily(w, tc.familySide);
    const goal = tc.travelGoalId as unknown as { title?: string; destination?: string } | null;
    items.push({
      _id: String(tc._id),
      sourceModule: 'travel_contribution',
      transactionId: tc.contributionCode,
      category: 'travel_gift',
      amount: tc.amount,
      isPhysicalGift: false,
      currency: 'INR',
      paymentMethod: tc.paymentMethod,
      status: tc.status,
      familySide: tc.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      event: w,
      transactedAt: tc.contributedAt || tc.createdAt,
      notes: tc.message,
      giftDetails: goal?.title ? `${goal.title}${goal.destination ? ` (${goal.destination})` : ''}` : undefined,
    });
  }

  for (const gg of goldTxs) {
    const w = (gg.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveFamily(w, gg.familySide);
    const isPhysical = gg.giftMode === 'physical';
    items.push({
      _id: String(gg._id),
      sourceModule: 'gold_gift',
      transactionId: gg.giftCode,
      category: 'gold_gift',
      amount: isPhysical ? 0 : gg.contributionAmount || 0,
      isPhysicalGift: isPhysical,
      estimatedValue: isPhysical ? gg.contributionAmount || 0 : undefined,
      currency: 'INR',
      paymentMethod: isPhysical ? 'physical_handover' : 'qr_payment',
      status: gg.status === 'delivered' || gg.status === 'paid' || gg.status === 'purchased' ? 'completed' : gg.status,
      familySide: gg.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      event: w,
      transactedAt: gg.createdAt,
      notes: gg.notes,
      giftDetails: `${gg.itemName} (${gg.metalType}, ${gg.purity}${gg.estimatedWeightGrams ? `, ${gg.estimatedWeightGrams}g` : ''})`,
    });
  }

  items.sort((a, b) => new Date(b.transactedAt).getTime() - new Date(a.transactedAt).getTime());
  return { moiTxs, goldTxs, items };
}

async function getAuthorizedInvitedWeddingContexts(
  userId: string,
  user: { phone?: string; email?: string; savedEventSlugs?: string[] },
  ownedWeddingIds: Set<string>
) {
  const phone = user.phone?.trim();
  const email = user.email?.trim().toLowerCase();
  const savedSlugs = (user.savedEventSlugs || []).map((s) => s.trim()).filter(Boolean);
  const upperSavedSlugs = savedSlugs.map((s) => s.toUpperCase());

  const [guestMatches, recipientMatches, directInvitations, savedQrs, savedInvitations, savedReferrals] =
    await Promise.all([
      Guest.find({
        isArchived: false,
        $or: [{ userId }, ...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])],
      }).lean(),
      phone || email
        ? InvitationRecipient.find({
            invitationStatus: { $ne: 'revoked' },
            $or: [...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])],
          }).lean()
        : Promise.resolve([]),
      Invitation.find({ targetUserId: userId, status: { $ne: 'revoked' } }).lean(),
      savedSlugs.length
        ? CollectionQr.find({
            $or: [
              { publicSlug: { $in: savedSlugs } },
              { qrTokenId: { $in: savedSlugs } },
              { qrCodeId: { $in: savedSlugs } },
            ],
            status: 'active',
          }).lean()
        : Promise.resolve([]),
      savedSlugs.length
        ? Invitation.find({
            $or: [{ shareSlug: { $in: savedSlugs } }, { opaqueToken: { $in: savedSlugs } }],
            status: { $ne: 'revoked' },
          }).lean()
        : Promise.resolve([]),
      upperSavedSlugs.length
        ? EventReferral.find({ referralCode: { $in: upperSavedSlugs }, status: 'active' }).lean()
        : Promise.resolve([]),
    ]);

  const allIds = [
    ...guestMatches.map((g) => String(g.weddingId)),
    ...recipientMatches.map((r) => String(r.weddingId)),
    ...directInvitations.map((i) => String(i.weddingId)),
    ...savedQrs.map((q) => String(q.weddingId)),
    ...savedInvitations.map((i) => String(i.weddingId)),
    ...savedReferrals.map((r) => String(r.weddingId)),
  ].filter((id) => id && !ownedWeddingIds.has(id));

  return {
    weddingIds: Array.from(new Set(allIds)),
    guestMatches,
    recipientMatches,
    directInvitations,
    savedQrs,
  };
}

router.get(
  '/dashboard',
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.user!.id).select('-passwordHash').lean();
    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    const [items, receivedItems, ownedContexts, unreadCount] = await Promise.all([
      fetchVerifiedGiftsGiven(req.user!.id),
      fetchGiftsReceived(req.user!.id),
      getOwnedEventContexts(req.user!.id),
      Notification.countDocuments({ recipientUserId: req.user!.id, isRead: false }),
    ]);

    const ownedWeddingIds = new Set(ownedContexts.map((c) => String(c.weddingId)));
    const { weddingIds, savedQrs } = await getAuthorizedInvitedWeddingContexts(
      req.user!.id,
      user,
      ownedWeddingIds
    );

    const rawEvents = weddingIds.length
      ? await Wedding.find({ _id: { $in: weddingIds }, isArchived: false })
          .select('weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName dynamicProfile eventPhotos weddingDate weddingTime venue district state status brideFamilyId groomFamilyId hostFamilyId')
          .lean()
      : [];

    let qrs = await CollectionQr.find({
      weddingId: { $in: rawEvents.map((e) => e._id) },
      status: 'active',
    })
      .select('weddingId familySide publicSlug qrCodeId')
      .lean();

    for (const ev of rawEvents) {
      // parallelize missing QR generation below
      void ev;
    }
    const missingQrEvents = rawEvents.filter(
      (ev) =>
        ['approved', 'upcoming', 'ongoing'].includes(String(ev.status)) &&
        !qrs.some((q) => String(q.weddingId) === String(ev._id))
    );
    if (missingQrEvents.length > 0) {
      const createdQrs = await Promise.all(
        missingQrEvents.map(async (ev) => {
          const famId = ev.hostFamilyId || ev.brideFamilyId || ev.groomFamilyId;
          const side = ev.hostFamilyId ? 'host' : ev.brideFamilyId ? 'bride' : 'groom';
          if (!famId) return null;
          const createdQr = await getOrCreateActiveCollectionQr({
            weddingId: String(ev._id),
            familyId: String(famId),
            familySide: side,
          });
          return {
            weddingId: ev._id,
            familySide: createdQr.familySide,
            publicSlug: createdQr.publicSlug,
            qrCodeId: createdQr.qrCodeId,
          };
        })
      );
      qrs = [...qrs, ...(createdQrs.filter(Boolean) as never[])];
    }

    const sorted = classifyAndSortEvents(rawEvents);

    const confirmedItems = items.filter((i) => i.status === 'completed' || i.status === 'paid');
    const confirmedReceived = receivedItems.filter((i) => i.status === 'completed' || i.status === 'paid');
    const pendingItems = items.filter((i) => i.status === 'pending');
    const totalMonetary = confirmedItems.reduce((sum, i) => sum + (i.isPhysicalGift ? 0 : i.amount), 0);
    const totalReceivedMonetary = confirmedReceived.reduce((sum, i) => sum + (i.isPhysicalGift ? 0 : i.amount), 0);
    const totalEvents = new Set(confirmedItems.map((i) => String((i.event as { _id?: unknown })?._id || '')).filter(Boolean)).size;
    const totalFamilies = new Set(confirmedItems.map((i) => i.familyId).filter(Boolean)).size;
    const rawAssignments = await EventOwnerAssignment.find({
      userId: req.user!.id,
      status: { $in: ['active', 'pending'] },
    })
      .populate('weddingId', 'weddingCode eventName eventTypeCode eventStructure weddingDate weddingTime venue status brideName groomName honoreeName')
      .sort({ createdAt: -1 })
      .lean();

    const activeEventOwnerships: Array<Record<string, unknown>> = [];
    const pendingEventRequests: Array<Record<string, unknown>> = [];
    for (const a of rawAssignments) {
      const w = a.weddingId as unknown as Record<string, unknown> | null;
      if (!w) continue;
      const wStatus = String(w.status || '');
      if (wStatus === 'completed' || wStatus === 'cancelled') continue;
      const entry = {
        assignmentId: String(a._id),
        weddingId: String(w._id),
        weddingCode: w.weddingCode,
        eventName: w.eventName,
        eventTypeCode: w.eventTypeCode,
        eventStructure: w.eventStructure,
        weddingDate: w.weddingDate,
        weddingTime: w.weddingTime,
        venue: w.venue,
        eventStatus: wStatus,
        familySide: a.familySide,
        role: a.role,
        assignmentStatus: a.status,
      };
      if (a.status === 'active' && (wStatus === 'upcoming' || wStatus === 'ongoing' || wStatus === 'approved' || wStatus === 'active')) {
        activeEventOwnerships.push(entry);
      } else {
        pendingEventRequests.push(entry);
      }
    }

    const [familyUrlSetting, familyAppDlSetting, familyAndroidSetting, familyIosSetting] = await Promise.all([
      SystemSetting.findOne({ settingKey: 'FAMILY_WEB_URL' }).lean(),
      SystemSetting.findOne({ settingKey: 'FAMILY_APP_DOWNLOAD_URL' }).lean(),
      SystemSetting.findOne({ settingKey: 'FAMILY_ANDROID_STORE_URL' }).lean(),
      SystemSetting.findOne({ settingKey: 'FAMILY_IOS_STORE_URL' }).lean(),
    ]);

    const readSettingUrl = (doc: { value?: unknown } | null, envFallback?: string): string => {
      const v = doc?.value;
      if (typeof v === 'string' && v.trim()) return v.trim();
      if (v && typeof v === 'object') {
        const obj = v as Record<string, unknown>;
        if (typeof obj.url === 'string' && obj.url.trim()) return obj.url.trim();
        if (typeof obj.value === 'string' && obj.value.trim()) return obj.value.trim();
      }
      return (envFallback || '').trim();
    };

    res.json({
      success: true,
      data: {
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
          isDemo: Boolean(user.isDemo),
        },
        activeEventOwnerships,
        pendingEventRequests,
        platformLinks: {
          familyWebUrl: readSettingUrl(familyUrlSetting, process.env.FAMILY_WEB_URL),
          familyAndroidStoreUrl: readSettingUrl(familyAndroidSetting, process.env.FAMILY_ANDROID_STORE_URL),
          familyIosStoreUrl: readSettingUrl(familyIosSetting, process.env.FAMILY_IOS_STORE_URL),
          familyAppScheme: String(process.env.FAMILY_APP_SCHEME || 'giftprojectfamily://dashboard'),
          familyAppDownloadUrl: readSettingUrl(familyAppDlSetting, process.env.FAMILY_APP_DOWNLOAD_URL),
        },
        unreadNotifications: unreadCount,
        kpis: {
          totalMonetaryContributions: totalMonetary,
          totalLifetimeGiftsReceived: totalReceivedMonetary,
          totalEventsConducted: ownedContexts.length,
          activeOwnedEvents: activeEventOwnerships.length,
          totalEventsContributed: totalEvents,
          totalRecipientFamilies: totalFamilies,
          totalGiftContributions: confirmedItems.length,
        },
        todayEvents: sorted.todayEvents,
        upcomingEvents: sorted.upcomingEvents.slice(0, 6),
        savedInvitations: savedQrs,
        recentContributions: items.slice(0, 5),
        recentGiftsReceived: receivedItems.slice(0, 5),
        pendingPayments: pendingItems.slice(0, 5),
        recentReceipts: confirmedItems.slice(0, 5),
        qrs,
      },
    });
  })
);

router.post(
  '/invitations/:slug/save',
  asyncHandler(async (req: Request, res: Response) => {
    const slug = p(req.params.slug).trim();
    if (!slug) {
      throw new AppError(400, 'Invalid invitation code', 'INVALID_INVITATION_INPUT');
    }

    let canonicalSlug = slug;
    let qr = await CollectionQr.findOne({
      $or: [{ publicSlug: slug }, { qrTokenId: slug }, { qrCodeId: slug }],
      status: 'active',
    }).lean();

    if (!qr) {
      const inv = await Invitation.findOne({
        $or: [{ shareSlug: slug }, { opaqueToken: slug }],
        status: { $ne: 'revoked' },
      }).lean();
      if (inv) {
        qr =
          inv.familySide !== 'both'
            ? await CollectionQr.findOne({ weddingId: inv.weddingId, familySide: inv.familySide, status: 'active' }).lean()
            : await CollectionQr.findOne({ weddingId: inv.weddingId, status: 'active' }).lean();
      }
    }

    if (!qr) {
      const refDoc = await EventReferral.findOne({ referralCode: slug.toUpperCase(), status: 'active' }).lean();
      if (refDoc) {
        qr = await CollectionQr.findOne({ weddingId: refDoc.weddingId, familySide: refDoc.familySide, status: 'active' }).lean();
      }
    }

    if (!qr) {
      throw new AppError(404, 'Invitation not found', 'INVITATION_NOT_FOUND');
    }
    canonicalSlug = qr.publicSlug;

    await User.findByIdAndUpdate(req.user!.id, { $addToSet: { savedEventSlugs: canonicalSlug } });
    res.json({ success: true, data: { slug: canonicalSlug, saved: true } });
  })
);

router.delete(
  '/invitations/:slug/save',
  asyncHandler(async (req: Request, res: Response) => {
    const slug = p(req.params.slug);
    await User.findByIdAndUpdate(req.user!.id, { $pull: { savedEventSlugs: slug } });
    res.json({ success: true, data: { slug, saved: false } });
  })
);

// User's own invitations / events based on authorized invitation associations only
router.get(
  '/invitations',
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    const savedSlugs = user.savedEventSlugs || [];
    const ownedContexts = await getOwnedEventContexts(req.user!.id);
    const ownedWeddingIds = new Set(ownedContexts.map((c) => String(c.weddingId)));

    const { weddingIds, guestMatches } = await getAuthorizedInvitedWeddingContexts(
      req.user!.id,
      user,
      ownedWeddingIds
    );

    const [events, qrs, invitations] = await Promise.all([
      weddingIds.length ? Wedding.find({ _id: { $in: weddingIds }, isArchived: false }).lean() : [],
      weddingIds.length ? CollectionQr.find({ weddingId: { $in: weddingIds }, status: 'active' }).lean() : [],
      weddingIds.length ? Invitation.find({ weddingId: { $in: weddingIds }, status: { $ne: 'revoked' } }).lean() : [],
    ]);

    const sorted = classifyAndSortEvents(events);

    res.json({
      success: true,
      data: {
        events: sorted.upcomingEvents,
        upcomingEvents: sorted.upcomingEvents,
        completedEvents: sorted.completedEvents,
        cancelledEvents: sorted.cancelledEvents,
        qrs,
        invitations,
        guestRecords: guestMatches,
        savedSlugs,
      },
    });
  })
);

router.post(
  '/invitations/:slug/rsvp',
  asyncHandler(async (req: Request, res: Response) => {
    const slug = p(req.params.slug);
    const rsvpStatus = String(req.body?.rsvpStatus || 'accepted') as 'accepted' | 'declined' | 'maybe';
    const attendeeCount = Math.max(1, Number(req.body?.attendeeCount || 1));

    const qr = await CollectionQr.findOne({ $or: [{ publicSlug: slug }, { qrTokenId: slug }], status: 'active' }).lean();
    if (!qr) throw new AppError(404, 'Event invitation not found', 'INVITATION_NOT_FOUND');

    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    const guest = await Guest.findOneAndUpdate(
      { weddingId: qr.weddingId, familySide: qr.familySide, userId: user._id },
      {
        $set: {
          rsvpStatus,
          invitedCount: attendeeCount,
          rsvpRespondedAt: new Date(),
          invitationStatus: 'sent',
        },
        $setOnInsert: {
          guestCode: `GST-${Date.now().toString(36).toUpperCase()}`,
          weddingId: qr.weddingId,
          familySide: qr.familySide,
          familyId: qr.familyId,
          userId: user._id,
          source: 'invitation',
          fullName: user.name,
          phone: user.phone,
          email: user.email,
        },
      },
      { new: true, upsert: true }
    ).lean();

    res.json({ success: true, data: guest });
  })
);

router.get(
  '/events',
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    const [ownedContexts, givenGifts] = await Promise.all([
      getOwnedEventContexts(req.user!.id),
      fetchVerifiedGiftsGiven(req.user!.id),
    ]);
    const ownedWeddingIds = new Set(ownedContexts.map((c) => String(c.weddingId)));

    const { weddingIds, guestMatches, recipientMatches } = await getAuthorizedInvitedWeddingContexts(
      req.user!.id,
      user,
      ownedWeddingIds
    );

    const rawEvents = weddingIds.length
      ? await Wedding.find({ _id: { $in: weddingIds }, isArchived: false })
          .select('weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName dynamicProfile eventPhotos weddingDate weddingTime venue district state status brideFamilyId groomFamilyId hostFamilyId')
          .lean()
      : [];

    const sorted = classifyAndSortEvents(rawEvents);
    let qrs = await CollectionQr.find({
      weddingId: { $in: rawEvents.map((e) => e._id) },
      status: 'active',
    })
      .select('weddingId familySide publicSlug qrCodeId')
      .lean();

    for (const ev of rawEvents) {
      if (['approved', 'upcoming', 'ongoing'].includes(String(ev.status)) && !qrs.some((q) => String(q.weddingId) === String(ev._id))) {
        const famId = ev.hostFamilyId || ev.brideFamilyId || ev.groomFamilyId;
        const side = ev.hostFamilyId ? 'host' : ev.brideFamilyId ? 'bride' : 'groom';
        if (famId) {
          const createdQr = await getOrCreateActiveCollectionQr({
            weddingId: String(ev._id),
            familyId: String(famId),
            familySide: side,
          });
          qrs = [...qrs, { weddingId: ev._id, familySide: createdQr.familySide, publicSlug: createdQr.publicSlug, qrCodeId: createdQr.qrCodeId } as never];
        }
      }
    }

    const othersMeta: Record<string, { invitingFamily: string; rsvpStatus: string; giftContributionStatus: string; canContribute: boolean }> = {};
    for (const ev of rawEvents) {
      const wid = String(ev._id);
      const gm = guestMatches.find((g) => String(g.weddingId) === wid);
      const rm = recipientMatches.find((r) => String(r.weddingId) === wid);
      const evGifts = givenGifts.filter((g) => String(g.event?._id || '') === wid);
      const hasPaidGift = evGifts.some((g) => (g.status === 'completed' || g.status === 'paid') && g.refundStatus !== 'refunded');
      const hasPendingGift = evGifts.some((g) => g.status === 'pending');
      const side = gm?.familySide || rm?.familySide || (ev.hostFamilyId ? 'host' : ev.brideFamilyId ? 'bride' : 'groom');
      othersMeta[wid] = {
        invitingFamily: side === 'bride' ? 'Bride Family' : side === 'groom' ? 'Groom Family' : 'Host Family',
        rsvpStatus: gm?.rsvpStatus || rm?.rsvpStatus || 'pending',
        giftContributionStatus: hasPaidGift ? 'contributed' : hasPendingGift ? 'pending' : 'not_contributed',
        canContribute: ['approved', 'upcoming', 'ongoing'].includes(String(ev.status)),
      };
    }

    res.json({
      success: true,
      data: {
        events: sorted.upcomingEvents,
        todayEvents: sorted.todayEvents,
        tomorrowEvents: sorted.tomorrowEvents,
        completedEvents: sorted.completedEvents,
        cancelledEvents: sorted.cancelledEvents,
        qrs,
        othersMeta,
      },
    });
  })
);

// Strictly scoped to authenticated user's own verified Gifts Given with filters & totals
router.get(
  '/contributions',
  asyncHandler(async (req: Request, res: Response) => {
    const items = await fetchVerifiedGiftsGiven(req.user!.id);

    const year = req.query.year ? Number(req.query.year) : undefined;
    const startDate = req.query.startDate ? new Date(String(req.query.startDate)).getTime() : undefined;
    const endDate = req.query.endDate ? new Date(String(req.query.endDate)).getTime() : undefined;
    const familyId = req.query.familyId ? String(req.query.familyId) : undefined;
    const category = req.query.category ? String(req.query.category) : undefined;
    const status = req.query.status ? String(req.query.status) : undefined;
    const paymentMode = req.query.paymentMode ? String(req.query.paymentMode) : undefined;
    const eventType = req.query.eventType ? String(req.query.eventType).toLowerCase() : undefined;
    const search = req.query.search ? String(req.query.search).trim().toLowerCase() : undefined;

    const filtered = items.filter((item) => {
      const dt = new Date(item.transactedAt);
      if (year && dt.getFullYear() !== year) return false;
      if (startDate && dt.getTime() < startDate) return false;
      if (endDate && dt.getTime() > endDate + 86399999) return false;
      if (familyId && item.familyId !== familyId) return false;
      if (category && item.category !== category) return false;
      if (status && item.status !== status) return false;
      if (paymentMode && item.paymentMethod !== paymentMode) return false;
      const ev = item.event as { eventTypeCode?: string; eventName?: string; brideName?: string; groomName?: string; honoreeName?: string } | null;
      if (eventType && String(ev?.eventTypeCode || '').toLowerCase() !== eventType) return false;
      if (search) {
        const hay = `${ev?.eventName || ''} ${ev?.brideName || ''} ${ev?.groomName || ''} ${ev?.honoreeName || ''} ${item.familyName || ''} ${item.transactionId}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const confirmed = filtered.filter((i) => i.status === 'completed' || i.status === 'paid');
    const netConfirmedMonetary = confirmed.reduce((sum, i) => sum + (i.isPhysicalGift ? 0 : i.amount), 0);
    const physicalGiftCount = confirmed.filter((i) => i.isPhysicalGift).length;
    const physicalGiftEstimatedValue = confirmed.reduce((sum, i) => sum + (i.isPhysicalGift ? i.estimatedValue || 0 : 0), 0);

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const total = filtered.length;
    const paged = req.query.page || req.query.limit ? filtered.slice((page - 1) * limit, page * limit) : filtered;

    res.json({
      success: true,
      data: {
        moiTransactions: paged.filter((i) => i.sourceModule === 'moi_transaction'),
        goldGifts: paged.filter((i) => i.sourceModule === 'gold_gift'),
        contributions: paged,
        pagination: {
          page,
          limit,
          total,
          hasMore: page * limit < total,
        },
        summary: {
          totalCount: filtered.length,
          confirmedCount: confirmed.length,
          netConfirmedMonetary,
          physicalGiftCount,
          physicalGiftEstimatedValue,
        },
      },
    });
  })
);

// Family-wise Gift History grouped by actual backend family IDs
router.get(
  '/families/history',
  asyncHandler(async (req: Request, res: Response) => {
    const { items } = await fetchUserContributions(req.user!.id);

    const familyMap = new Map<
      string,
      {
        familyId: string;
        familyName: string;
        familySide: string;
        totalMonetaryContributions: number;
        totalGiftContributions: number;
        eventIds: Set<string>;
        yearBreakdown: Map<number, { year: number; totalAmount: number; count: number }>;
        eventBreakdown: Map<string, { eventId: string; eventName: string; eventDate?: unknown; totalAmount: number; count: number }>;
        transactions: UnifiedContributionItem[];
      }
    >();

    for (const item of items) {
      if (!item.familyId) continue;
      const key = item.familyId;
      if (!familyMap.has(key)) {
        familyMap.set(key, {
          familyId: key,
          familyName: item.familyName || 'Host Family',
          familySide: item.familySide,
          totalMonetaryContributions: 0,
          totalGiftContributions: 0,
          eventIds: new Set(),
          yearBreakdown: new Map(),
          eventBreakdown: new Map(),
          transactions: [],
        });
      }
      const entry = familyMap.get(key)!;
      entry.transactions.push(item);

      const isConfirmed = item.status === 'completed' || item.status === 'paid';
      const amt = isConfirmed && !item.isPhysicalGift ? item.amount : 0;
      if (isConfirmed) {
        entry.totalMonetaryContributions += amt;
        entry.totalGiftContributions += 1;
      }

      const ev = item.event as { _id?: unknown; eventName?: string; brideName?: string; groomName?: string; honoreeName?: string; weddingDate?: unknown } | null;
      const evId = ev?._id ? String(ev._id) : '';
      if (evId) {
        entry.eventIds.add(evId);
        const evName = ev?.brideName && ev?.groomName ? `${ev.brideName} & ${ev.groomName}` : ev?.honoreeName || ev?.eventName || 'Event';
        const curEv = entry.eventBreakdown.get(evId) || { eventId: evId, eventName: evName, eventDate: ev?.weddingDate, totalAmount: 0, count: 0 };
        curEv.totalAmount += amt;
        curEv.count += 1;
        entry.eventBreakdown.set(evId, curEv);
      }

      const yr = new Date(item.transactedAt).getFullYear();
      const curYr = entry.yearBreakdown.get(yr) || { year: yr, totalAmount: 0, count: 0 };
      curYr.totalAmount += amt;
      curYr.count += 1;
      entry.yearBreakdown.set(yr, curYr);
    }

    const families = Array.from(familyMap.values()).map((f) => ({
      familyId: f.familyId,
      familyName: f.familyName,
      familySide: f.familySide,
      totalMonetaryContributions: f.totalMonetaryContributions,
      totalEvents: f.eventIds.size,
      totalGiftContributions: f.totalGiftContributions,
      yearBreakdown: Array.from(f.yearBreakdown.values()).sort((a, b) => b.year - a.year),
      eventBreakdown: Array.from(f.eventBreakdown.values()),
      transactions: f.transactions,
    }));

    res.json({ success: true, data: families });
  })
);

// Export user's contribution history as Excel or PDF
router.get(
  '/contributions/export',
  asyncHandler(async (req: Request, res: Response) => {
    const format = String(req.query.format || 'xlsx').toLowerCase();
    const { items } = await fetchUserContributions(req.user!.id);

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="gift-project-history.pdf"');
      const doc = new PDFDocument({ margin: 40 });
      doc.pipe(res);
      doc.fontSize(18).text('Gift Project — Lifetime Gift History', { align: 'center' });
      doc.moveDown();
      for (const item of items) {
        const ev = item.event as { eventName?: string; brideName?: string; groomName?: string; honoreeName?: string } | null;
        const evName = ev?.brideName && ev?.groomName ? `${ev.brideName} & ${ev.groomName}` : ev?.honoreeName || ev?.eventName || 'Event';
        doc
          .fontSize(10)
          .text(
            `${new Date(item.transactedAt).toLocaleDateString('en-IN')} | ${item.transactionId} | ${evName} | ${item.familyName || item.familySide} | ${item.category} | INR ${item.amount} | ${item.status}`
          );
      }
      doc.end();
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Gift History');
    sheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Transaction ID', key: 'txId', width: 24 },
      { header: 'Event', key: 'event', width: 28 },
      { header: 'Recipient Family', key: 'family', width: 24 },
      { header: 'Category', key: 'category', width: 16 },
      { header: 'Amount (INR)', key: 'amount', width: 15 },
      { header: 'Payment Method', key: 'method', width: 16 },
      { header: 'Status', key: 'status', width: 14 },
    ];

    for (const item of items) {
      const ev = item.event as { eventName?: string; brideName?: string; groomName?: string; honoreeName?: string } | null;
      const evName = ev?.brideName && ev?.groomName ? `${ev.brideName} & ${ev.groomName}` : ev?.honoreeName || ev?.eventName || 'Event';
      sheet.addRow({
        date: new Date(item.transactedAt).toISOString().slice(0, 10),
        txId: item.transactionId,
        event: evName,
        family: item.familyName || item.familySide,
        category: item.category,
        amount: item.amount,
        method: item.paymentMethod,
        status: item.status,
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="gift-project-history.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  })
);

router.get(
  '/contributions/:id/receipt',
  asyncHandler(async (req: Request, res: Response) => {
    const id = p(req.params.id);
    const { items } = await fetchUserContributions(req.user!.id);
    const match = items.find((i) => i._id === id || i.transactionId === id);

    if (!match) {
      throw new AppError(404, 'Contribution record not found or unauthorized', 'CONTRIBUTION_NOT_FOUND');
    }

    const user = await User.findById(req.user!.id).lean();
    res.json({
      success: true,
      data: {
        receiptNumber: `RCP-${match.transactionId}`,
        transactionId: match.transactionId,
        contributorName: user?.name || 'Contributor',
        amount: match.amount,
        currency: match.currency,
        category: match.category,
        paymentMethod: match.paymentMethod,
        status: match.status,
        familySide: match.familySide,
        familyName: match.familyName,
        event: match.event,
        giftDetails: match.giftDetails,
        notes: match.notes,
        transactedAt: match.transactedAt,
      },
    });
  })
);

router.get(
  '/notifications',
  asyncHandler(async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const [items, total] = await Promise.all([
      Notification.find({ recipientUserId: req.user!.id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ recipientUserId: req.user!.id }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, hasMore: page * limit < total } });
  })
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await Notification.findOneAndUpdate(
      { _id: p(req.params.id), recipientUserId: req.user!.id },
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
    res.json({ success: true });
  })
);

router.get(
  '/profile',
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.user!.id).select('-passwordHash').lean();
    res.json({ success: true, data: user });
  })
);

router.patch(
  '/profile',
  asyncHandler(async (req: Request, res: Response) => {
    const {
      name,
      phone,
      alternatePhone,
      dateOfBirth,
      familyName,
      avatarUrl,
      preferredLanguage,
      address,
      preferences,
    } = req.body || {};

    const currentUser = await User.findById(req.user!.id).lean();
    if (!currentUser) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    const updateSet: Record<string, unknown> = {};
    if (name !== undefined && String(name).trim()) updateSet.name = String(name).trim();
    if (phone !== undefined) {
      const nextPhone = String(phone).trim();
      if (nextPhone && currentUser.phone && nextPhone !== currentUser.phone) {
        throw new AppError(400, 'Use the verified mobile number change flow to update your primary mobile number', 'PHONE_VERIFICATION_REQUIRED');
      }
      if (nextPhone && !currentUser.phone) {
        const conflict = await User.findOne({ phone: nextPhone, _id: { $ne: currentUser._id } }).lean();
        if (conflict) throw new AppError(409, 'This mobile number is already linked to another account', 'PHONE_IN_USE');
        updateSet.phone = nextPhone;
      }
    }
    if (alternatePhone !== undefined) updateSet.alternatePhone = String(alternatePhone).trim();
    if (dateOfBirth !== undefined) updateSet.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    if (familyName !== undefined) updateSet.familyName = String(familyName).trim();
    if (avatarUrl !== undefined) updateSet.avatarUrl = String(avatarUrl).trim();
    if (preferredLanguage === 'en' || preferredLanguage === 'ta') updateSet.preferredLanguage = preferredLanguage;
    if (address && typeof address === 'object') updateSet.address = address;
    if (preferences && typeof preferences === 'object') updateSet.preferences = preferences;

    const updated = await User.findByIdAndUpdate(
      req.user!.id,
      { $set: updateSet },
      { new: true }
    )
      .select('-passwordHash')
      .lean();
    res.json({ success: true, data: updated });
  })
);

router.post(
  '/profile/phone-change/request',
  asyncHandler(async (req: Request, res: Response) => {
    const newPhone = String(req.body?.newPhone || '').trim();
    const currentPassword = String(req.body?.currentPassword || '');
    if (!newPhone || !currentPassword) {
      throw new AppError(400, 'Current password and new mobile number are required', 'VALIDATION_ERROR');
    }

    const user = await User.findById(req.user!.id).select('+passwordHash');
    if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    const ok = await user.comparePassword(currentPassword);
    if (!ok) {
      throw new AppError(401, 'Current password verification failed', 'INVALID_PASSWORD');
    }

    const conflict = await User.findOne({ phone: newPhone, _id: { $ne: user._id } }).lean();
    if (conflict) {
      throw new AppError(409, 'This mobile number is already linked to another account', 'PHONE_IN_USE');
    }

    const otp = String(crypto.randomInt(100000, 999999));
    user.pendingPhone = newPhone;
    user.pendingPhoneOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.pendingPhoneOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await recordAuditLog({
      req,
      userId: String(user._id),
      action: 'MOBILE_CHANGE_REQUESTED',
      module: 'profile',
      recordId: String(user._id),
    });

    const isProd = getEnv().NODE_ENV === 'production';
    res.json({ success: true, data: { requested: true, ...(!isProd ? { devOtp: otp } : {}) } });
  })
);

router.post(
  '/profile/phone-change/verify',
  asyncHandler(async (req: Request, res: Response) => {
    const otp = String(req.body?.otp || '').trim();
    if (!otp) throw new AppError(400, 'Verification OTP is required', 'VALIDATION_ERROR');

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const user = await User.findOne({
      _id: req.user!.id,
      pendingPhoneOtpHash: otpHash,
      pendingPhoneOtpExpiresAt: { $gt: new Date() },
    }).select('+pendingPhone +pendingPhoneOtpHash +pendingPhoneOtpExpiresAt');

    if (!user || !user.pendingPhone) {
      throw new AppError(400, 'Invalid or expired verification code', 'INVALID_OTP');
    }

    const previousPhone = user.phone;
    user.phone = user.pendingPhone;
    user.phoneVerified = true;
    user.pendingPhone = undefined;
    user.pendingPhoneOtpHash = undefined;
    user.pendingPhoneOtpExpiresAt = undefined;
    await user.save();

    await recordAuditLog({
      req,
      userId: String(user._id),
      action: 'MOBILE_NUMBER_CHANGED',
      module: 'profile',
      recordId: String(user._id),
      previousValues: { phone: previousPhone },
      newValues: { phone: user.phone },
    });

    res.json({ success: true, data: { phone: user.phone, phoneVerified: true } });
  })
);

// Register a new event as an authenticated User (enters pending_approval workflow — never bypasses approval)
router.post(
  '/events/register',
  asyncHandler(async (req: Request, res: Response) => {
    if (req.user?.isDemo) {
      throw new AppError(403, 'Demo sessions cannot register new events.', 'DEMO_ACTION_DISABLED');
    }
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    const {
      eventTypeCode = 'wedding',
      eventName,
      brideName,
      groomName,
      honoreeName,
      familyHeadName,
      weddingDate,
      weddingTime,
      venue,
      address,
      district,
      state,
      pincode,
      referralCodeUsed,
      familySide: requestedFamilySide,
      dynamicProfile,
      greetingConfig,
    } = req.body || {};

    if (!weddingDate || !weddingTime || !venue || !address || !district || !state || !pincode) {
      throw new AppError(400, 'Event date, time, venue, address, district, state, and pincode are required', 'VALIDATION_ERROR');
    }

    const parsedDate = new Date(weddingDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError(400, 'Please enter a valid event date (YYYY-MM-DD).', 'VALIDATION_ERROR');
    }

    const cleanPincode = String(pincode).trim();
    if (!/^\d{6}$/.test(cleanPincode)) {
      throw new AppError(400, 'Please enter a valid 6-digit PIN code.', 'VALIDATION_ERROR');
    }

    const eventType = await EventType.findOne({ code: String(eventTypeCode).toLowerCase(), isActive: true }).lean();
    const structure = eventType?.structure || (brideName && groomName ? 'dual' : 'single');

    if (structure === 'dual' && (!String(brideName || '').trim() || !String(groomName || '').trim())) {
      throw new AppError(400, 'Bride name and Groom name are required for dual-family events.', 'VALIDATION_ERROR');
    }
    if (structure === 'single' && !String(honoreeName || familyHeadName || '').trim()) {
      throw new AppError(400, 'Honoree or Host Family Head name is required.', 'VALIDATION_ERROR');
    }

    // Duplicate-submission protection: check recent identical event by same user & date
    const existingDuplicate = await Wedding.findOne({
      createdBy: user._id,
      eventName: eventName || eventType?.name || 'Celebration',
      weddingDate: parsedDate,
      venue: String(venue).trim(),
      isArchived: false,
    }).lean();
    if (existingDuplicate) {
      res.status(200).json({ success: true, data: existingDuplicate, deduplicated: true });
      return;
    }

    let organizerId: unknown;
    if (referralCodeUsed) {
      const org = await Organizer.findOne({
        referralCode: String(referralCodeUsed).toUpperCase(),
        isActive: true,
        approvalStatus: 'approved',
      }).lean();
      if (org) organizerId = org._id;
    }

    const weddingCode = generateCode('WED');
    let brideFamilyId: unknown;
    let groomFamilyId: unknown;
    let hostFamilyId: unknown;
    let familySide: 'bride' | 'groom' | 'host' = 'host';

    if (structure === 'dual') {
      if (String(requestedFamilySide || '').toLowerCase() === 'groom') {
        familySide = 'groom';
        let gf = await GroomFamily.findOne({ $or: [{ userId: user._id }, { email: user.email }] });
        if (!gf) {
          gf = await GroomFamily.create({
            familyCode: generateCode('GRF'),
            familySide: 'groom',
            userId: user._id,
            familyHeadName: String(familyHeadName || user.familyName || user.name).trim(),
            contactPersonName: String(familyHeadName || user.name).trim(),
            phone: user.phone || '0000000000',
            email: user.email,
            address,
            city: district,
            state,
            pincode: cleanPincode,
            approvalStatus: 'pending',
            accountStatus: 'active',
            assignedWeddings: [],
          });
        }
        groomFamilyId = gf._id;
      } else {
        familySide = 'bride';
        let bf = await BrideFamily.findOne({ $or: [{ userId: user._id }, { email: user.email }] });
        if (!bf) {
          bf = await BrideFamily.create({
            familyCode: generateCode('BRF'),
            familySide: 'bride',
            userId: user._id,
            familyHeadName: String(familyHeadName || user.familyName || user.name).trim(),
            contactPersonName: String(familyHeadName || user.name).trim(),
            phone: user.phone || '0000000000',
            email: user.email,
            address,
            city: district,
            state,
            pincode: cleanPincode,
            approvalStatus: 'pending',
            accountStatus: 'active',
            assignedWeddings: [],
          });
        }
        brideFamilyId = bf._id;
      }
    } else {
      familySide = 'host';
      let hf = await HostFamily.findOne({ $or: [{ userId: user._id }, { email: user.email }] });
      if (!hf) {
        hf = await HostFamily.create({
          familyCode: generateCode('HSF'),
          familySide: 'host',
          userId: user._id,
          familyHeadName: String(familyHeadName || user.familyName || user.name).trim(),
          contactPersonName: String(familyHeadName || user.name).trim(),
          phone: user.phone || '0000000000',
          email: user.email,
          address,
          city: district,
          state,
          pincode: cleanPincode,
          approvalStatus: 'pending',
          accountStatus: 'active',
          assignedWeddings: [],
        });
      }
      hostFamilyId = hf._id;
    }

    const wedding = await Wedding.create({
      weddingCode,
      eventTypeId: eventType?._id,
      eventTypeCode: eventType?.code || String(eventTypeCode).toLowerCase(),
      eventName: eventName || eventType?.name || 'Celebration',
      eventStructure: structure,
      brideName: brideName || '',
      groomName: groomName || '',
      honoreeName: honoreeName || user.name,
      weddingDate: parsedDate,
      weddingTime,
      venue,
      address,
      district,
      state,
      pincode: cleanPincode,
      organizerId,
      referralCodeUsed: referralCodeUsed ? String(referralCodeUsed).toUpperCase() : undefined,
      brideFamilyId,
      groomFamilyId,
      hostFamilyId,
      dynamicProfile: dynamicProfile && typeof dynamicProfile === 'object' ? dynamicProfile : {},
      greetingConfig: greetingConfig && typeof greetingConfig === 'object' ? greetingConfig : {},
      status: 'pending_approval',
      createdBy: user._id,
    });

    const targetFamilyId = brideFamilyId || groomFamilyId || hostFamilyId;
    if (brideFamilyId) {
      await BrideFamily.findByIdAndUpdate(brideFamilyId, { $addToSet: { assignedWeddings: wedding._id } });
    } else if (groomFamilyId) {
      await GroomFamily.findByIdAndUpdate(groomFamilyId, { $addToSet: { assignedWeddings: wedding._id } });
    } else if (hostFamilyId) {
      await HostFamily.findByIdAndUpdate(hostFamilyId, { $addToSet: { assignedWeddings: wedding._id } });
    }

    await EventOwnerAssignment.create({
      userId: user._id,
      weddingId: wedding._id,
      familyId: targetFamilyId,
      familySide,
      role: 'event_owner',
      status: 'pending',
    });

    await recordAuditLog({
      req,
      action: 'USER_EVENT_REGISTERED',
      module: 'weddings',
      recordId: String(wedding._id),
      newValues: { weddingCode, status: 'pending_approval' },
    });

    res.status(201).json({ success: true, data: wedding });
  })
);

// Read-only Completed/Owned Event Detail (invitations, referrals, guests, contributors, moi, settlements)
router.get(
  '/my-events/:id/history',
  asyncHandler(async (req: Request, res: Response) => {
    const weddingId = p(req.params.id);
    const assignment = await EventOwnerAssignment.findOne({ userId: req.user!.id, weddingId }).lean();
    const contexts = await getOwnedEventContexts(req.user!.id);
    const ctx = contexts.find((c) => c.weddingId === weddingId);
    if (!assignment && !ctx) {
      throw new AppError(403, 'You are not authorized to view this event history', 'FORBIDDEN');
    }

    const familySide = assignment?.familySide || ctx?.familySide || 'host';
    const [wedding, invitations, guests, contributors, moiTransactions, giftContributions, goldGifts, travelContributions, settlements] = await Promise.all([
      Wedding.findById(weddingId).lean(),
      Invitation.find({ weddingId, familySide: { $in: [familySide, 'both'] } }).lean(),
      Guest.find({ weddingId, familySide, isArchived: false }).lean(),
      Contributor.find({ weddingId, familySide }).lean(),
      MoiTransaction.find({ weddingId, familySide }).sort({ transactedAt: -1 }).limit(150).lean(),
      GiftContribution.find({ weddingId, familySide }).sort({ createdAt: -1 }).limit(100).lean(),
      GoldGift.find({ weddingId, familySide }).sort({ createdAt: -1 }).limit(100).lean(),
      TravelContribution.find({ weddingId, familySide }).sort({ createdAt: -1 }).limit(100).lean(),
      SettlementRequest.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!wedding) throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');

    res.json({
      success: true,
      data: {
        wedding,
        familySide,
        invitations,
        guests,
        contributors,
        moiTransactions,
        giftContributions,
        goldGifts,
        travelContributions,
        settlements,
      },
    });
  })
);

router.get(
  '/my-events/:id/report',
  asyncHandler(async (req: Request, res: Response) => {
    const weddingId = p(req.params.id);
    const format = String(req.query.format || 'pdf').toLowerCase();
    const assignment = await EventOwnerAssignment.findOne({ userId: req.user!.id, weddingId }).lean();
    const contexts = await getOwnedEventContexts(req.user!.id);
    const ctx = contexts.find((c) => c.weddingId === weddingId);
    if (!assignment && !ctx) {
      throw new AppError(403, 'You are not authorized to export this event report', 'FORBIDDEN');
    }
    const familySide = assignment?.familySide || ctx?.familySide || 'host';
    const [wedding, contributors, moiTransactions, settlements] = await Promise.all([
      Wedding.findById(weddingId).lean(),
      Contributor.find({ weddingId, familySide }).lean(),
      MoiTransaction.find({ weddingId, familySide }).sort({ transactedAt: -1 }).lean(),
      SettlementRequest.find({ weddingId, familySide }).sort({ createdAt: -1 }).lean(),
    ]);
    if (!wedding) throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');

    if (format === 'xlsx') {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Event Report');
      ws.addRow(['Event', wedding.eventName || wedding.weddingCode]);
      ws.addRow(['Event Code', wedding.weddingCode]);
      ws.addRow(['Family Side', familySide]);
      ws.addRow([]);
      ws.addRow(['Transaction ID', 'Contributor', 'Method', 'Amount (INR)', 'Status', 'Date']);
      for (const tx of moiTransactions) {
        ws.addRow([
          tx.transactionId,
          tx.contributorName,
          tx.paymentMethod,
          tx.amount,
          tx.transactionStatus,
          tx.transactedAt ? new Date(tx.transactedAt).toLocaleDateString('en-IN') : '',
        ]);
      }
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="event-report-${wedding.weddingCode}.xlsx"`);
      await wb.xlsx.write(res);
      res.end();
      return;
    }

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="event-report-${wedding.weddingCode}.pdf"`);
    doc.pipe(res);
    doc.fontSize(18).text(`Gift Project — Event Report`, { align: 'left' });
    doc.moveDown(0.5);
    doc.fontSize(11).text(`Event: ${wedding.eventName} (${wedding.weddingCode})`);
    doc.text(`Date: ${wedding.weddingDate ? new Date(wedding.weddingDate).toLocaleDateString('en-IN') : '—'} • Venue: ${wedding.venue || '—'}`);
    doc.text(`Family Side: ${familySide.toUpperCase()} • Contributors: ${contributors.length} • Settlements: ${settlements.length}`);
    doc.moveDown();
    doc.fontSize(12).text('Moi & Gift Transactions:', { underline: true });
    doc.moveDown(0.3);
    for (const tx of moiTransactions.slice(0, 80)) {
      doc.fontSize(9.5).text(
        `${tx.transactionId} | ${tx.contributorName} | ${tx.paymentMethod} | INR ${tx.amount} | ${tx.transactionStatus}`
      );
    }
    doc.end();
  })
);

// My Event History (all events owned/managed by the authenticated User)
router.get(
  '/my-events',
  asyncHandler(async (req: Request, res: Response) => {
    const assignments = await EventOwnerAssignment.find({ userId: req.user!.id }).lean();
    const contexts = await getOwnedEventContexts(req.user!.id);
    const weddingIds = Array.from(new Set([...assignments.map((a) => String(a.weddingId)), ...contexts.map((c) => c.weddingId)]));

    const weddings = weddingIds.length
      ? await Wedding.find({ _id: { $in: weddingIds } }).sort({ weddingDate: -1 }).lean()
      : [];

    const [received, settlements, guests, payments] = await Promise.all([
      fetchGiftsReceived(req.user!.id),
      weddingIds.length ? SettlementRequest.find({ weddingId: { $in: weddingIds } }).lean() : Promise.resolve([]),
      weddingIds.length ? Guest.find({ weddingId: { $in: weddingIds }, isArchived: false }).select('weddingId familySide').lean() : Promise.resolve([]),
      weddingIds.length ? PaymentTransaction.find({ weddingId: { $in: weddingIds } }).select('weddingId familySide platformFeeAmount grossAmount status').lean() : Promise.resolve([]),
    ]);

    const enriched = weddings.map((w) => {
      const wid = String(w._id);
      const assign = assignments.find((a) => String(a.weddingId) === wid);
      const ctx = contexts.find((c) => c.weddingId === wid);
      const familySide = assign?.familySide || ctx?.familySide || 'host';

      const evGifts = received.filter((r) => String((r.event as { _id?: unknown })?._id) === wid);
      const confirmed = evGifts.filter((g) => (g.status === 'completed' || g.status === 'paid') && g.refundStatus !== 'refunded');
      const totalConfirmedMoi = confirmed.reduce((s, g) => s + (g.isPhysicalGift ? 0 : g.amount), 0);
      const cashTotal = confirmed.filter((g) => g.paymentMethod === 'cash' || g.paymentMethod === 'cash_moi').reduce((s, g) => s + (g.isPhysicalGift ? 0 : g.amount), 0);
      const digitalTotal = confirmed.filter((g) => g.paymentMethod !== 'cash' && g.paymentMethod !== 'cash_moi' && !g.isPhysicalGift).reduce((s, g) => s + g.amount, 0);
      const productCount = confirmed.filter((g) => g.sourceModule === 'gift_contribution' && g.isPhysicalGift).length;
      const goldCount = confirmed.filter((g) => g.sourceModule === 'gold_gift').length;
      const travelCount = confirmed.filter((g) => g.sourceModule === 'travel_contribution').length;
      const physicalCount = confirmed.filter((g) => g.isPhysicalGift).length;

      const evSettlements = settlements.filter((s) => String(s.weddingId) === wid && s.familySide === familySide);
      const evGuests = guests.filter((g) => String(g.weddingId) === wid && g.familySide === familySide);
      const evPayments = payments.filter((pItem) => String(pItem.weddingId) === wid && pItem.familySide === familySide);
      const platformCharges = evPayments
        .filter((pItem) => pItem.status === 'completed')
        .reduce((s, pItem) => s + Number(pItem.platformFeeAmount || 0), 0);
      const refundTotal = evGifts
        .filter((g) => g.refundStatus === 'refunded')
        .reduce((s, g) => s + (g.isPhysicalGift ? 0 : g.amount), 0);
      const settlementAmount = evSettlements.reduce((s, st) => s + Number(st.netPayableAmount || st.requestedAmount || 0), 0);
      const latestSettlementStatus = evSettlements[0]?.status || 'not_requested';

      return {
        ...w,
        familySide,
        approvalStatus: assign?.status || (['approved', 'upcoming', 'ongoing', 'completed'].includes(String(w.status)) ? 'active' : 'pending'),
        summary: {
          guestCount: evGuests.length,
          totalConfirmedMoi,
          cashTotal,
          digitalTotal,
          physicalCount,
          productCount,
          goldCount,
          travelCount,
          platformCharges,
          refundTotal,
          settlementAmount,
          settlementStatus: latestSettlementStatus,
          contributorCount: confirmed.length,
          settlements: evSettlements,
        },
      };
    });

    res.json({
      success: true,
      data: {
        pending: enriched.filter((e) => e.status === 'pending_approval' || e.status === 'draft'),
        upcoming: enriched.filter((e) => e.status === 'approved' || e.status === 'upcoming'),
        ongoing: enriched.filter((e) => e.status === 'ongoing'),
        completed: enriched.filter((e) => e.status === 'completed' && !e.isArchived),
        cancelled: enriched.filter((e) => e.status === 'cancelled'),
        archived: enriched.filter((e) => e.isArchived),
        all: enriched,
      },
    });
  })
);

// Gifts Received across all events owned by the authenticated User
router.get(
  '/gifts-received',
  asyncHandler(async (req: Request, res: Response) => {
    const items = await fetchGiftsReceived(req.user!.id);
    const eventId = req.query.eventId ? String(req.query.eventId) : undefined;
    const category = req.query.category ? String(req.query.category) : undefined;
    const status = req.query.status ? String(req.query.status) : undefined;
    const year = req.query.year ? Number(req.query.year) : undefined;
    const startDate = req.query.startDate ? new Date(String(req.query.startDate)).getTime() : undefined;
    const endDate = req.query.endDate ? new Date(String(req.query.endDate)).getTime() : undefined;
    const search = req.query.search ? String(req.query.search).trim().toLowerCase() : undefined;

    const filtered = items.filter((item) => {
      const ev = item.event as { _id?: unknown; eventName?: string; brideName?: string; groomName?: string; honoreeName?: string } | null;
      const ts = new Date(item.transactedAt).getTime();
      if (eventId && String(ev?._id || '') !== eventId) return false;
      if (category && item.category !== category) return false;
      if (status && item.status !== status) return false;
      if (year && new Date(item.transactedAt).getFullYear() !== year) return false;
      if (startDate && !Number.isNaN(startDate) && ts < startDate) return false;
      if (endDate && !Number.isNaN(endDate) && ts > endDate + 86400000) return false;
      if (search) {
        const hay = `${item.counterpartyName || ''} ${item.transactionId} ${ev?.eventName || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const confirmed = filtered.filter((i) => i.status === 'completed' || i.status === 'paid');
    const netConfirmedMonetary = confirmed.reduce((s, i) => s + (i.isPhysicalGift ? 0 : i.amount), 0);

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const total = filtered.length;
    const paged = req.query.page || req.query.limit ? filtered.slice((page - 1) * limit, page * limit) : filtered;

    res.json({
      success: true,
      data: {
        items: paged,
        pagination: {
          page,
          limit,
          total,
          hasMore: page * limit < total,
        },
        summary: {
          totalCount: filtered.length,
          confirmedCount: confirmed.length,
          netConfirmedMonetary,
          physicalGiftCount: confirmed.filter((i) => i.isPhysicalGift).length,
        },
      },
    });
  })
);

// Bidirectional Family-wise Gift Relationships (Given vs Received)
router.get(
  '/relationships/families',
  asyncHandler(async (req: Request, res: Response) => {
    const [given, received] = await Promise.all([
      fetchVerifiedGiftsGiven(req.user!.id),
      fetchGiftsReceived(req.user!.id),
    ]);

    const map = new Map<
      string,
      {
        familyId: string;
        familyName: string;
        totalGivenMonetary: number;
        totalReceivedMonetary: number;
        givenCount: number;
        receivedCount: number;
        eventIds: Set<string>;
        transactions: Array<Record<string, unknown>>;
      }
    >();

    const ensure = (fid: string, fname: string) => {
      if (!map.has(fid)) {
        map.set(fid, {
          familyId: fid,
          familyName: fname || 'Family',
          totalGivenMonetary: 0,
          totalReceivedMonetary: 0,
          givenCount: 0,
          receivedCount: 0,
          eventIds: new Set(),
          transactions: [],
        });
      }
      return map.get(fid)!;
    };

    for (const g of given) {
      if (!g.familyId) continue;
      const entry = ensure(g.familyId, g.familyName || 'Family');
      const ok = (g.status === 'completed' || g.status === 'paid') && g.refundStatus !== 'refunded';
      if (ok) {
        entry.totalGivenMonetary += g.isPhysicalGift ? 0 : g.amount;
        entry.givenCount += 1;
      }
      if ((g.event as { _id?: unknown })?._id) entry.eventIds.add(String((g.event as { _id?: unknown })._id));
      entry.transactions.push({ ...g, direction: 'given' });
    }

    for (const r of received) {
      const key = r.counterpartyUserId || r.familyId;
      if (!key) continue;
      const entry = ensure(key, r.counterpartyName || 'Contributor');
      const ok = (r.status === 'completed' || r.status === 'paid') && r.refundStatus !== 'refunded';
      if (ok) {
        entry.totalReceivedMonetary += r.isPhysicalGift ? 0 : r.amount;
        entry.receivedCount += 1;
      }
      if ((r.event as { _id?: unknown })?._id) entry.eventIds.add(String((r.event as { _id?: unknown })._id));
      entry.transactions.push({ ...r, direction: 'received' });
    }

    res.json({
      success: true,
      data: Array.from(map.values()).map((e) => ({
        familyId: e.familyId,
        familyName: e.familyName,
        totalGivenMonetary: e.totalGivenMonetary,
        totalReceivedMonetary: e.totalReceivedMonetary,
        givenCount: e.givenCount,
        receivedCount: e.receivedCount,
        totalEvents: e.eventIds.size,
        transactions: e.transactions,
      })),
    });
  })
);

// Bidirectional Person-wise Gift Relationships
router.get(
  '/relationships/persons',
  asyncHandler(async (req: Request, res: Response) => {
    const [given, received] = await Promise.all([
      fetchVerifiedGiftsGiven(req.user!.id),
      fetchGiftsReceived(req.user!.id),
    ]);

    const map = new Map<
      string,
      {
        personUserId: string;
        personName: string;
        totalGivenMonetary: number;
        totalReceivedMonetary: number;
        givenCount: number;
        receivedCount: number;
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
          transactions: [],
        });
      }
      return map.get(uid)!;
    };

    for (const g of given) {
      if (!g.counterpartyUserId) continue;
      const entry = ensure(g.counterpartyUserId, g.counterpartyName || 'Host');
      const ok = (g.status === 'completed' || g.status === 'paid') && g.refundStatus !== 'refunded';
      if (ok) {
        entry.totalGivenMonetary += g.isPhysicalGift ? 0 : g.amount;
        entry.givenCount += 1;
      }
      entry.transactions.push({ ...g, direction: 'given' });
    }

    for (const r of received) {
      if (!r.counterpartyUserId) continue;
      const entry = ensure(r.counterpartyUserId, r.counterpartyName || 'Contributor');
      const ok = (r.status === 'completed' || r.status === 'paid') && r.refundStatus !== 'refunded';
      if (ok) {
        entry.totalReceivedMonetary += r.isPhysicalGift ? 0 : r.amount;
        entry.receivedCount += 1;
      }
      entry.transactions.push({ ...r, direction: 'received' });
    }

    res.json({ success: true, data: Array.from(map.values()) });
  })
);

// Verified Historical Contribution Claim (prevents duplicate & unauthorized claims)
router.post(
  '/contributions/claim',
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    const transactionId = String(req.body?.transactionId || '').trim();
    const verificationPhone = String(req.body?.phone || user.phone || '').trim();
    if (!transactionId || !verificationPhone) {
      throw new AppError(400, 'Transaction reference and verified mobile number are required to claim', 'VALIDATION_ERROR');
    }

    const moi = await MoiTransaction.findOne({ transactionId });
    if (!moi) {
      throw new AppError(404, 'Contribution record not found', 'CONTRIBUTION_NOT_FOUND');
    }
    if (moi.contributorUserId) {
      throw new AppError(409, 'This contribution is already linked to a verified user account', 'ALREADY_CLAIMED');
    }
    if (!moi.contributorPhone || moi.contributorPhone.trim() !== verificationPhone) {
      throw new AppError(403, 'Identity verification failed: mobile number does not match the recorded contribution', 'CLAIM_VERIFICATION_FAILED');
    }

    moi.contributorUserId = user._id as never;
    moi.claimStatus = 'claimed';
    await moi.save();

    await recordAuditLog({
      req,
      action: 'HISTORICAL_CONTRIBUTION_CLAIMED',
      module: 'contributions',
      recordId: String(moi._id),
      newValues: { contributorUserId: String(user._id), transactionId },
    });

    res.json({ success: true, data: { transactionId: moi.transactionId, claimStatus: 'claimed' } });
  })
);

export default router;
