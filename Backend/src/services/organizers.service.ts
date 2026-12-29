import { Request } from 'express';
import {
  CommissionRule,
  MoiTransaction,
  Organizer,
  OrganizerCommission,
  OrganizerReferral,
  SettlementRecord,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode, generateReferralCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { recordAuditLog } from './audit.service.js';
import { postFinancialLedgerEntry } from './finance.helper.js';

export async function listOrganizers(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.status && query.status !== 'all') {
    filter.approvalStatus = String(query.status);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ fullName: rx }, { companyName: rx }, { email: rx }, { phone: rx }, { referralCode: rx }, { organizerCode: rx }];
  }

  return paginateQuery(
    Organizer,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'fullName', 'approvalStatus', 'organizerCode'],
    },
    [{ path: 'commissionRuleId', select: 'ruleCode name calculationType percentageRate fixedAmount' }]
  );
}

export async function createOrganizer(data: Record<string, unknown>, req: Request) {
  const fullName = String(data.fullName || 'ORG');
  const referralCode = data.referralCode
    ? String(data.referralCode).toUpperCase().trim()
    : generateReferralCode(fullName);

  const organizer = await Organizer.create({
    ...data,
    organizerCode: generateCode('ORG'),
    referralCode,
  });

  await recordAuditLog({
    req,
    action: 'ORGANIZER_CREATED',
    module: 'organizers',
    recordId: String(organizer._id),
    newValues: { organizerCode: organizer.organizerCode, referralCode: organizer.referralCode },
  });

  return organizer;
}

export async function updateOrganizer(id: string, data: Record<string, unknown>, req: Request) {
  const organizer = await Organizer.findById(id);
  if (!organizer) {
    throw new AppError(404, 'Organizer not found', 'NOT_FOUND');
  }
  const previous = {
    approvalStatus: organizer.approvalStatus,
    commissionRuleId: organizer.commissionRuleId,
    isActive: organizer.isActive,
  };
  Object.assign(organizer, data);
  await organizer.save();

  await recordAuditLog({
    req,
    action: 'ORGANIZER_UPDATED',
    module: 'organizers',
    recordId: id,
    previousValues: previous,
    newValues: data,
  });

  return organizer;
}

export async function approveOrganizer(
  id: string,
  decision: { approvalStatus: 'approved' | 'rejected' | 'suspended'; rejectionReason?: string },
  req: Request
) {
  const organizer = await Organizer.findById(id);
  if (!organizer) {
    throw new AppError(404, 'Organizer not found', 'NOT_FOUND');
  }
  const previousStatus = organizer.approvalStatus;
  organizer.approvalStatus = decision.approvalStatus;
  organizer.rejectionReason = decision.rejectionReason;
  if (decision.approvalStatus === 'approved') {
    organizer.approvedBy = req.user?.id as never;
    organizer.approvedAt = new Date();
  }
  await organizer.save();

  await recordAuditLog({
    req,
    action: 'ORGANIZER_APPROVAL_UPDATED',
    module: 'organizers',
    recordId: id,
    previousValues: { approvalStatus: previousStatus },
    newValues: { approvalStatus: organizer.approvalStatus },
    reason: decision.rejectionReason,
  });

  return organizer;
}

export async function getOrganizerDetails(id: string) {
  const organizer = await Organizer.findById(id).populate('commissionRuleId').lean();
  if (!organizer) {
    throw new AppError(404, 'Organizer not found', 'NOT_FOUND');
  }

  const [referrals, referredWeddings, commissions, settlements] = await Promise.all([
    OrganizerReferral.find({ organizerId: id })
      .populate('weddingId', 'weddingCode brideName groomName weddingDate status')
      .sort({ createdAt: -1 })
      .lean(),
    Wedding.find({ organizerId: id, isArchived: false })
      .select('weddingCode brideName groomName weddingDate status district state')
      .sort({ weddingDate: -1 })
      .lean(),
    OrganizerCommission.find({ organizerId: id })
      .populate('weddingId', 'weddingCode brideName groomName status')
      .sort({ createdAt: -1 })
      .lean(),
    SettlementRecord.find({ beneficiaryType: 'organizer', beneficiaryId: id })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return { organizer, referrals, referredWeddings, commissions, settlements };
}

export async function evaluateOrganizerCommissionForWedding(weddingId: string, req?: Request) {
  const wedding = await Wedding.findById(weddingId);
  if (!wedding || !wedding.organizerId) {
    return null;
  }

  const organizer = await Organizer.findById(wedding.organizerId);
  if (!organizer || organizer.approvalStatus !== 'approved' || !organizer.isActive) {
    return null;
  }

  const now = new Date();
  const rule = organizer.commissionRuleId
    ? await CommissionRule.findOne({ _id: organizer.commissionRuleId, isActive: true }).lean()
    : await CommissionRule.findOne({
        isActive: true,
        effectiveFrom: { $lte: now },
        $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
      })
        .sort({ isDefault: -1, createdAt: -1 })
        .lean();

  if (!rule) {
    return null;
  }

  const completedMoiAgg = await MoiTransaction.aggregate([
    { $match: { weddingId: wedding._id, transactionStatus: 'completed', refundStatus: { $ne: 'refunded' } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const basisAmount = completedMoiAgg[0]?.total ?? 0;

  const meetsStatus = rule.eligibleWeddingStatuses.includes(wedding.status);
  const meetsKyc = !rule.requiresKycVerified || organizer.kycVerified;
  const meetsMinimum = basisAmount >= rule.minEligibleAmount;
  const isEligible = meetsStatus && meetsKyc && meetsMinimum;

  let calculatedAmount = 0;
  if (isEligible) {
    if (rule.calculationType === 'percentage') {
      calculatedAmount = (basisAmount * rule.percentageRate) / 100;
    } else if (rule.calculationType === 'fixed') {
      calculatedAmount = rule.fixedAmount;
    } else {
      calculatedAmount = (basisAmount * rule.percentageRate) / 100 + rule.fixedAmount;
    }
    if (typeof rule.maxCommissionCap === 'number' && rule.maxCommissionCap > 0) {
      calculatedAmount = Math.min(calculatedAmount, rule.maxCommissionCap);
    }
    calculatedAmount = Math.round(calculatedAmount * 100) / 100;
  }

  const referral = await OrganizerReferral.findOne({ organizerId: organizer._id, weddingId: wedding._id });
  const existing = await OrganizerCommission.findOne({ organizerId: organizer._id, weddingId: wedding._id });

  if (existing && existing.settlementStatus === 'settled') {
    return existing;
  }

  if (existing) {
    existing.basisAmount = basisAmount;
    existing.calculatedAmount = calculatedAmount;
    existing.eligibilityStatus = isEligible ? 'eligible' : 'ineligible';
    existing.commissionRuleId = rule._id;
    existing.ruleSnapshot = {
      name: rule.name,
      calculationType: rule.calculationType,
      percentageRate: rule.percentageRate,
      fixedAmount: rule.fixedAmount,
      minEligibleAmount: rule.minEligibleAmount,
    };
    await existing.save();
    return existing;
  }

  const commission = await OrganizerCommission.create({
    commissionCode: generateCode('COM'),
    organizerId: organizer._id,
    weddingId: wedding._id,
    referralId: referral?._id,
    commissionRuleId: rule._id,
    basisAmount,
    calculatedAmount,
    ruleSnapshot: {
      name: rule.name,
      calculationType: rule.calculationType,
      percentageRate: rule.percentageRate,
      fixedAmount: rule.fixedAmount,
      minEligibleAmount: rule.minEligibleAmount,
    },
    eligibilityStatus: isEligible ? 'eligible' : 'ineligible',
    settlementStatus: 'unsettled',
  });

  if (calculatedAmount > 0) {
    await postFinancialLedgerEntry({
      weddingId: wedding._id,
      accountType: 'organizer_payable',
      entityId: organizer._id,
      entryType: 'credit',
      category: 'organizer_commission',
      amount: calculatedAmount,
      referenceModel: 'OrganizerCommission',
      referenceId: commission._id,
      description: `Organizer commission accrued under rule ${rule.ruleCode}`,
      createdBy: req?.user?.id,
    });
  }

  return commission;
}
