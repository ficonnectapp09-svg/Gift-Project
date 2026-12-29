import { Request } from 'express';
import { Model, Types } from 'mongoose';
import { FamilySide } from '../constants/enums.js';
import {
  BrideFamily,
  GiftRegistry,
  GroomFamily,
  Guest,
  HostFamily,
  MoiTransaction,
  SettlementRecord,
  SettlementRequest,
  TravelGoal,
  Wedding,
} from '../models/index.js';
import { IFamilyAccount } from '../models/_familyBase.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { assertFamilySideMatch } from '../middleware/familyIsolation.js';
import { recordAuditLog } from './audit.service.js';

function getFamilyModel(side: FamilySide): Model<IFamilyAccount> {
  if (side === 'host') return HostFamily;
  return side === 'bride' ? BrideFamily : GroomFamily;
}

export async function listFamilies(side: FamilySide, query: Record<string, unknown>, req: Request) {
  assertFamilySideMatch(side, undefined, req.user?.familySideScope);
  const Model = getFamilyModel(side);
  const filter: Record<string, unknown> = { familySide: side };
  if (query.status && query.status !== 'all') {
    filter.approvalStatus = String(query.status);
  }
  if (query.accountStatus && query.accountStatus !== 'all') {
    filter.accountStatus = String(query.accountStatus);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ familyCode: rx }, { familyHeadName: rx }, { contactPersonName: rx }, { email: rx }, { phone: rx }];
  }

  return paginateQuery(
    Model,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'familyHeadName', 'approvalStatus', 'accountStatus', 'familyCode'],
    },
    [{ path: 'assignedWeddings', select: 'weddingCode brideName groomName weddingDate status' }]
  );
}

export async function createFamily(side: FamilySide, data: Record<string, unknown>, req: Request) {
  assertFamilySideMatch(side, data.familySide as string | undefined, req.user?.familySideScope);
  const Model = getFamilyModel(side);

  const family = await Model.create({
    ...data,
    familySide: side,
    familyCode: generateCode(side === 'bride' ? 'BRD' : 'GRM'),
  });

  if (Array.isArray(data.assignedWeddings) && data.assignedWeddings.length > 0) {
    const field = side === 'bride' ? 'brideFamilyId' : 'groomFamilyId';
    await Wedding.updateMany({ _id: { $in: data.assignedWeddings } }, { $set: { [field]: family._id } });
  }

  await recordAuditLog({
    req,
    action: `${side.toUpperCase()}_FAMILY_CREATED`,
    module: `${side}_families`,
    recordId: String(family._id),
    newValues: { familyCode: family.familyCode, familyHeadName: family.familyHeadName, familySide: side },
  });

  return family;
}

export async function updateFamily(side: FamilySide, id: string, data: Record<string, unknown>, req: Request) {
  assertFamilySideMatch(side, data.familySide as string | undefined, req.user?.familySideScope);
  const Model = getFamilyModel(side);
  const family = await Model.findOne({ _id: id, familySide: side });
  if (!family) {
    throw new AppError(404, `${side} family account not found`, 'NOT_FOUND');
  }

  const prev = { approvalStatus: family.approvalStatus, accountStatus: family.accountStatus };
  const safeData = { ...data };
  delete safeData.familySide;
  Object.assign(family, safeData);
  await family.save();

  await recordAuditLog({
    req,
    action: `${side.toUpperCase()}_FAMILY_UPDATED`,
    module: `${side}_families`,
    recordId: id,
    previousValues: prev,
    newValues: safeData,
  });

  return family;
}

export async function approveFamily(
  side: FamilySide,
  id: string,
  decision: { approvalStatus: 'approved' | 'rejected' | 'suspended'; notes?: string },
  req: Request
) {
  assertFamilySideMatch(side, undefined, req.user?.familySideScope);
  const Model = getFamilyModel(side);
  const family = await Model.findOne({ _id: id, familySide: side });
  if (!family) {
    throw new AppError(404, `${side} family account not found`, 'NOT_FOUND');
  }

  const prevStatus = family.approvalStatus;
  family.approvalStatus = decision.approvalStatus;
  if (decision.notes) family.notes = decision.notes;
  if (decision.approvalStatus === 'approved') {
    family.approvedBy = req.user?.id as never;
    family.approvedAt = new Date();
  }
  await family.save();

  await recordAuditLog({
    req,
    action: `${side.toUpperCase()}_FAMILY_APPROVAL`,
    module: `${side}_families`,
    recordId: id,
    previousValues: { approvalStatus: prevStatus },
    newValues: { approvalStatus: family.approvalStatus },
    reason: decision.notes,
  });

  return family;
}

export async function assignWeddingToFamily(side: FamilySide, id: string, weddingId: string, req: Request) {
  assertFamilySideMatch(side, undefined, req.user?.familySideScope);
  const Model = getFamilyModel(side);
  const [family, wedding] = await Promise.all([
    Model.findOne({ _id: id, familySide: side }),
    Wedding.findById(weddingId),
  ]);
  if (!family) throw new AppError(404, `${side} family account not found`, 'NOT_FOUND');
  if (!wedding || wedding.isArchived) throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');

  if (!family.assignedWeddings.some((w) => String(w) === weddingId)) {
    family.assignedWeddings.push(new Types.ObjectId(weddingId));
    await family.save();
  }

  if (side === 'bride') {
    wedding.brideFamilyId = family._id;
  } else {
    wedding.groomFamilyId = family._id;
  }
  await wedding.save();

  await recordAuditLog({
    req,
    action: `${side.toUpperCase()}_FAMILY_WEDDING_ASSIGNED`,
    module: `${side}_families`,
    recordId: id,
    newValues: { weddingId },
  });

  return family;
}

export async function getFamilyProfileDetails(side: FamilySide, id: string, req: Request) {
  assertFamilySideMatch(side, undefined, req.user?.familySideScope);
  const Model = getFamilyModel(side);
  const family = await Model.findOne({ _id: id, familySide: side })
    .populate('assignedWeddings', 'weddingCode brideName groomName weddingDate venue status')
    .lean();

  if (!family) {
    throw new AppError(404, `${side} family account not found`, 'NOT_FOUND');
  }

  const weddingIds = (family.assignedWeddings ?? []).map((w: { _id?: Types.ObjectId }) => w._id ?? w);
  const beneficiaryType = side === 'bride' ? 'bride_family' : 'groom_family';

  // Enforce strict family-side isolation across every linked query
  const [guests, moiContributions, giftRegistries, travelGoals, settlementRequests, settlementRecords] =
    await Promise.all([
      Guest.find({ weddingId: { $in: weddingIds }, familySide: side, isArchived: false })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      MoiTransaction.find({ weddingId: { $in: weddingIds }, familySide: side })
        .sort({ transactedAt: -1 })
        .limit(100)
        .lean(),
      GiftRegistry.find({ weddingId: { $in: weddingIds }, familySide: side })
        .populate('productId', 'name price')
        .lean(),
      TravelGoal.find({ weddingId: { $in: weddingIds }, familySide: { $in: [side, 'both'] } }).lean(),
      SettlementRequest.find({ beneficiaryType, beneficiaryId: id }).sort({ createdAt: -1 }).lean(),
      SettlementRecord.find({ beneficiaryType, beneficiaryId: id }).sort({ createdAt: -1 }).lean(),
    ]);

  return {
    family,
    guests,
    moiContributions,
    giftRegistries,
    travelGoals,
    settlementRequests,
    settlementRecords,
  };
}
