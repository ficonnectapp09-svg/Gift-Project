import { Request } from 'express';
import {
  AuditLog,
  BrideFamily,
  CollectionAssignment,
  FinancialLedgerEntry,
  GiftContribution,
  GiftRegistry,
  GroomFamily,
  Guest,
  Invitation,
  InvitationDispatch,
  MoiCard,
  MoiTransaction,
  Organizer,
  OrganizerCommission,
  OrganizerReferral,
  TravelContribution,
  TravelGoal,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { buildDateRangeFilter } from '../validators/common.validator.js';
import { verifyFamilyBelongsToSide } from '../middleware/familyIsolation.js';
import { recordAuditLog } from './audit.service.js';
import { activateEventOwnerPermissions, cancelEventLifecycle, completeEventLifecycle } from './eventLifecycle.service.js';
import { evaluateOrganizerCommissionForWedding } from './organizers.service.js';

export async function listWeddings(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { isArchived: false };
  if (query.status && query.status !== 'all') {
    filter.status = String(query.status);
  }
  if (query.state) {
    filter.state = new RegExp(escapeRegex(String(query.state)), 'i');
  }
  if (query.district) {
    filter.district = new RegExp(escapeRegex(String(query.district)), 'i');
  }
  if (query.organizerId) {
    filter.organizerId = String(query.organizerId);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ weddingCode: rx }, { brideName: rx }, { groomName: rx }, { venue: rx }, { district: rx }];
  }
  Object.assign(filter, buildDateRangeFilter(query.startDate as string, query.endDate as string, 'weddingDate'));

  return paginateQuery(
    Wedding,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'weddingDate'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['weddingDate', 'createdAt', 'brideName', 'groomName', 'status', 'weddingCode'],
    },
    [
      { path: 'organizerId', select: 'organizerCode fullName companyName referralCode' },
      { path: 'brideFamilyId', select: 'familyCode familyHeadName contactPersonName phone approvalStatus' },
      { path: 'groomFamilyId', select: 'familyCode familyHeadName contactPersonName phone approvalStatus' },
    ]
  );
}

export async function createWedding(data: Record<string, unknown>, req: Request) {
  let organizerId = data.organizerId ? String(data.organizerId) : undefined;
  let referralCodeUsed = data.referralCodeUsed ? String(data.referralCodeUsed).toUpperCase().trim() : undefined;

  if (referralCodeUsed && !organizerId) {
    const orgByCode = await Organizer.findOne({ referralCode: referralCodeUsed }).lean();
    if (!orgByCode) {
      throw new AppError(400, 'Invalid organizer referral code provided', 'INVALID_REFERRAL_CODE');
    }
    organizerId = String(orgByCode._id);
  } else if (organizerId) {
    const org = await Organizer.findById(organizerId).lean();
    if (!org) {
      throw new AppError(404, 'Organizer not found', 'ORGANIZER_NOT_FOUND');
    }
    referralCodeUsed = referralCodeUsed ?? org.referralCode;
  }

  if (data.brideFamilyId) {
    await verifyFamilyBelongsToSide(String(data.brideFamilyId), 'bride');
  }
  if (data.groomFamilyId) {
    await verifyFamilyBelongsToSide(String(data.groomFamilyId), 'groom');
  }

  const wedding = await Wedding.create({
    ...data,
    weddingCode: generateCode('WED'),
    organizerId,
    referralCodeUsed,
    createdBy: req.user?.id,
  });

  if (data.brideFamilyId) {
    await BrideFamily.findByIdAndUpdate(data.brideFamilyId, { $addToSet: { assignedWeddings: wedding._id } });
  }
  if (data.groomFamilyId) {
    await GroomFamily.findByIdAndUpdate(data.groomFamilyId, { $addToSet: { assignedWeddings: wedding._id } });
  }

  if (organizerId) {
    await OrganizerReferral.findOneAndUpdate(
      { organizerId, weddingId: wedding._id },
      {
        $set: {
          organizerId,
          referralCode: referralCodeUsed || 'DIRECT',
          weddingId: wedding._id,
          referredContactName: `${wedding.brideName} & ${wedding.groomName}`,
          status: wedding.status === 'approved' || wedding.status === 'upcoming' ? 'wedding_approved' : 'wedding_created',
        },
      },
      { upsert: true, new: true }
    );
  }

  await recordAuditLog({
    req,
    action: 'WEDDING_CREATED',
    module: 'weddings',
    recordId: String(wedding._id),
    newValues: { weddingCode: wedding.weddingCode, brideName: wedding.brideName, groomName: wedding.groomName },
  });

  return wedding;
}

export async function updateWedding(id: string, data: Record<string, unknown>, req: Request) {
  const existing = await Wedding.findById(id);
  if (!existing || existing.isArchived) {
    throw new AppError(404, 'Wedding not found', 'NOT_FOUND');
  }
  if (data.brideFamilyId) {
    await verifyFamilyBelongsToSide(String(data.brideFamilyId), 'bride');
  }
  if (data.groomFamilyId) {
    await verifyFamilyBelongsToSide(String(data.groomFamilyId), 'groom');
  }

  const previousValues = existing.toObject() as unknown as Record<string, unknown>;
  Object.assign(existing, data);
  await existing.save();

  if (data.brideFamilyId) {
    await BrideFamily.findByIdAndUpdate(data.brideFamilyId, { $addToSet: { assignedWeddings: existing._id } });
  }
  if (data.groomFamilyId) {
    await GroomFamily.findByIdAndUpdate(data.groomFamilyId, { $addToSet: { assignedWeddings: existing._id } });
  }

  await recordAuditLog({
    req,
    action: 'WEDDING_UPDATED',
    module: 'weddings',
    recordId: id,
    previousValues: { status: previousValues.status, venue: previousValues.venue, weddingDate: previousValues.weddingDate },
    newValues: data,
  });

  return existing;
}

export async function approveOrUpdateWeddingStatus(
  id: string,
  decision: { status: string; remarks?: string },
  req: Request
) {
  const wedding = await Wedding.findById(id);
  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Wedding not found', 'NOT_FOUND');
  }
  const previousStatus = wedding.status;
  wedding.status = decision.status as typeof wedding.status;
  wedding.approvalRemarks = decision.remarks ?? wedding.approvalRemarks;
  if (['approved', 'upcoming'].includes(decision.status)) {
    wedding.approvedBy = req.user?.id as never;
    wedding.approvedAt = new Date();
  }
  await wedding.save();

  if (['approved', 'upcoming', 'ongoing'].includes(decision.status)) {
    await activateEventOwnerPermissions(String(wedding._id));
  } else if (decision.status === 'completed') {
    await completeEventLifecycle(String(wedding._id), req);
  } else if (decision.status === 'cancelled') {
    await cancelEventLifecycle(String(wedding._id), req);
  }

  if (wedding.organizerId) {
    await OrganizerReferral.updateMany(
      { organizerId: wedding.organizerId, weddingId: wedding._id },
      {
        $set: {
          status: ['approved', 'upcoming', 'ongoing', 'completed'].includes(decision.status)
            ? 'wedding_approved'
            : decision.status === 'rejected'
            ? 'rejected'
            : 'wedding_created',
        },
      }
    );
    if (['approved', 'upcoming', 'completed'].includes(decision.status)) {
      await evaluateOrganizerCommissionForWedding(String(wedding._id), req);
    }
  }

  await recordAuditLog({
    req,
    action: 'WEDDING_STATUS_CHANGED',
    module: 'weddings',
    recordId: id,
    previousValues: { status: previousStatus },
    newValues: { status: wedding.status },
    reason: decision.remarks,
  });

  return wedding;
}

export async function archiveWedding(id: string, req: Request) {
  const wedding = await Wedding.findById(id);
  if (!wedding) {
    throw new AppError(404, 'Wedding not found', 'NOT_FOUND');
  }
  wedding.isArchived = true;
  await wedding.save();

  await recordAuditLog({
    req,
    action: 'WEDDING_ARCHIVED',
    module: 'weddings',
    recordId: id,
  });
  return wedding;
}

export async function getWeddingWorkspace(weddingId: string, tab = 'overview') {
  const wedding = await Wedding.findById(weddingId)
    .populate('organizerId', 'organizerCode fullName companyName email phone referralCode approvalStatus')
    .populate('brideFamilyId')
    .populate('groomFamilyId')
    .lean();

  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Wedding not found', 'NOT_FOUND');
  }

  if (tab === 'overview') {
    const [guestsCount, cardsCount, moiAgg, giftAgg, travelAgg, assignmentsCount] = await Promise.all([
      Guest.countDocuments({ weddingId, isArchived: false }),
      MoiCard.countDocuments({ weddingId }),
      MoiTransaction.aggregate([
        { $match: { weddingId: wedding._id, transactionStatus: 'completed', refundStatus: { $ne: 'refunded' } } },
        { $group: { _id: '$familySide', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      GiftContribution.aggregate([
        { $match: { weddingId: wedding._id, status: 'completed', refundStatus: { $ne: 'refunded' } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      TravelContribution.aggregate([
        {
          $match: {
            weddingId: wedding._id,
            status: 'completed',
            isConfirmed: true,
            isEligible: true,
            refundStatus: { $ne: 'refunded' },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      CollectionAssignment.countDocuments({ weddingId }),
    ]);

    return {
      tab: 'overview',
      wedding,
      metrics: {
        guestsCount,
        cardsCount,
        brideMoiTotal: moiAgg.find((m) => m._id === 'bride')?.total ?? 0,
        groomMoiTotal: moiAgg.find((m) => m._id === 'groom')?.total ?? 0,
        giftTotal: giftAgg[0]?.total ?? 0,
        travelTotal: travelAgg[0]?.total ?? 0,
        assignmentsCount,
      },
    };
  }

  if (tab === 'bride_family') {
    const brideFamily = wedding.brideFamilyId
      ? await BrideFamily.findById(wedding.brideFamilyId).lean()
      : await BrideFamily.findOne({ assignedWeddings: wedding._id }).lean();
    const brideMoi = await MoiTransaction.aggregate([
      { $match: { weddingId: wedding._id, familySide: 'bride', transactionStatus: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    return { tab, wedding, brideFamily, totals: brideMoi[0] ?? { total: 0, count: 0 } };
  }

  if (tab === 'groom_family') {
    const groomFamily = wedding.groomFamilyId
      ? await GroomFamily.findById(wedding.groomFamilyId).lean()
      : await GroomFamily.findOne({ assignedWeddings: wedding._id }).lean();
    const groomMoi = await MoiTransaction.aggregate([
      { $match: { weddingId: wedding._id, familySide: 'groom', transactionStatus: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    return { tab, wedding, groomFamily, totals: groomMoi[0] ?? { total: 0, count: 0 } };
  }

  if (tab === 'guests') {
    const guests = await Guest.find({ weddingId, isArchived: false }).sort({ createdAt: -1 }).limit(200).lean();
    return { tab, wedding, items: guests };
  }

  if (tab === 'moi_cards') {
    const cards = await MoiCard.find({ weddingId }).sort({ createdAt: -1 }).limit(200).lean();
    return { tab, wedding, items: cards };
  }

  if (tab === 'moi_transactions') {
    const transactions = await MoiTransaction.find({ weddingId })
      .populate('guestId', 'fullName phone')
      .populate('collectionExecutiveId', 'fullName executiveCode')
      .sort({ transactedAt: -1 })
      .limit(200)
      .lean();
    return { tab, wedding, items: transactions };
  }

  if (tab === 'gift_registry') {
    const [registries, contributions] = await Promise.all([
      GiftRegistry.find({ weddingId }).populate('productId vendorId categoryId').lean(),
      GiftContribution.find({ weddingId }).sort({ contributedAt: -1 }).limit(100).lean(),
    ]);
    return { tab, wedding, registries, contributions };
  }

  if (tab === 'travel_sponsorship') {
    const [goals, contributions] = await Promise.all([
      TravelGoal.find({ weddingId }).populate('partnerId packageId').lean(),
      TravelContribution.find({ weddingId }).sort({ contributedAt: -1 }).limit(100).lean(),
    ]);
    return { tab, wedding, goals, contributions };
  }

  if (tab === 'invitations') {
    const [invitations, dispatches] = await Promise.all([
      Invitation.find({ weddingId }).sort({ createdAt: -1 }).lean(),
      InvitationDispatch.find({ weddingId }).sort({ createdAt: -1 }).limit(100).lean(),
    ]);
    return { tab, wedding, invitations, dispatches };
  }

  if (tab === 'collections') {
    const assignments = await CollectionAssignment.find({ weddingId })
      .populate('executiveId', 'executiveCode fullName phone status')
      .sort({ shiftDate: -1 })
      .lean();
    return { tab, wedding, items: assignments };
  }

  if (tab === 'finance') {
    const [ledgerEntries, commissions] = await Promise.all([
      FinancialLedgerEntry.find({ weddingId }).sort({ postedAt: -1 }).limit(150).lean(),
      OrganizerCommission.find({ weddingId }).populate('organizerId', 'fullName organizerCode').lean(),
    ]);
    return { tab, wedding, ledgerEntries, commissions };
  }

  if (tab === 'reports') {
    const [moiByCategory, guestRsvp] = await Promise.all([
      MoiTransaction.aggregate([
        { $match: { weddingId: wedding._id, transactionStatus: 'completed' } },
        { $group: { _id: { category: '$category', side: '$familySide' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Guest.aggregate([
        { $match: { weddingId: wedding._id, isArchived: false } },
        { $group: { _id: { side: '$familySide', rsvp: '$rsvpStatus' }, count: { $sum: 1 } } },
      ]),
    ]);
    return { tab, wedding, moiByCategory, guestRsvp };
  }

  if (tab === 'activity_history') {
    const logs = await AuditLog.find({ recordId: weddingId }).sort({ timestamp: -1 }).limit(100).lean();
    return { tab, wedding, items: logs };
  }

  throw new AppError(400, `Unsupported wedding workspace tab: ${tab}`, 'INVALID_WORKSPACE_TAB');
}
