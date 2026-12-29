import { Request } from 'express';
import {
  TravelContribution,
  TravelGoal,
  TravelPackage,
  TravelPartner,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { recordAuditLog } from './audit.service.js';
import { postFinancialLedgerEntry } from './finance.helper.js';

export async function listTravelPartners(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ agencyName: rx }, { partnerCode: rx }, { contactPerson: rx }];
  }
  return paginateQuery(TravelPartner, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function createTravelPartner(data: Record<string, unknown>, req: Request) {
  const partner = await TravelPartner.create({ ...data, partnerCode: generateCode('TRV') });
  await recordAuditLog({ req, action: 'TRAVEL_PARTNER_CREATED', module: 'travel', recordId: String(partner._id), newValues: { partnerCode: partner.partnerCode } });
  return partner;
}

export async function listTravelPackages(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.packageType && query.packageType !== 'all') filter.packageType = String(query.packageType);
  if (query.partnerId) filter.partnerId = String(query.partnerId);
  return paginateQuery(TravelPackage, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'partnerId', select: 'agencyName partnerCode' },
  ]);
}

export async function createTravelPackage(data: Record<string, unknown>, req: Request) {
  const pkg = await TravelPackage.create({ ...data, packageCode: generateCode('TPK') });
  await recordAuditLog({ req, action: 'TRAVEL_PACKAGE_CREATED', module: 'travel', recordId: String(pkg._id), newValues: { packageCode: pkg.packageCode } });
  return pkg;
}

export async function listTravelGoals(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.travelType && query.travelType !== 'all') filter.travelType = String(query.travelType);
  if (query.bookingStatus && query.bookingStatus !== 'all') filter.bookingStatus = String(query.bookingStatus);

  const result = await paginateQuery(TravelGoal, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'weddingId', select: 'weddingCode brideName groomName weddingDate' },
    { path: 'partnerId', select: 'agencyName partnerCode' },
    { path: 'packageId', select: 'title packageType destination basePrice' },
  ]);

  return {
    ...result,
    items: result.items.map((g) => ({
      ...g,
      remainingAmount: Math.max(0, g.targetAmount - g.confirmedEligibleAmount),
    })),
  };
}

export async function createTravelGoal(data: Record<string, unknown>, req: Request) {
  const wedding = await Wedding.findById(data.weddingId).lean();
  if (!wedding || wedding.isArchived) throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');

  const goal = await TravelGoal.create({
    ...data,
    goalCode: generateCode('TGL'),
    confirmedEligibleAmount: 0,
  });

  await recordAuditLog({ req, action: 'TRAVEL_GOAL_CREATED', module: 'travel', recordId: String(goal._id), newValues: { goalCode: goal.goalCode, targetAmount: goal.targetAmount } });
  return { ...goal.toObject(), remainingAmount: goal.targetAmount };
}

/**
 * Critical domain rule: Calculate remaining sponsorship using confirmed eligible contributions ONLY.
 */
export async function recalculateTravelGoalConfirmedBalance(goalId: string) {
  const goal = await TravelGoal.findById(goalId);
  if (!goal) throw new AppError(404, 'Travel goal not found', 'NOT_FOUND');

  const agg = await TravelContribution.aggregate([
    {
      $match: {
        travelGoalId: goal._id,
        status: 'completed',
        isConfirmed: true,
        isEligible: true,
        refundStatus: { $ne: 'refunded' },
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const confirmedEligibleAmount = agg[0]?.total ?? 0;
  goal.confirmedEligibleAmount = confirmedEligibleAmount;

  if (goal.bookingStatus === 'fundraising' && confirmedEligibleAmount >= goal.targetAmount) {
    goal.bookingStatus = 'goal_reached';
  }
  await goal.save();

  return {
    goal,
    confirmedEligibleAmount,
    remainingAmount: Math.max(0, goal.targetAmount - confirmedEligibleAmount),
  };
}

export async function addTravelContribution(goalId: string, data: Record<string, unknown>, req: Request) {
  const goal = await TravelGoal.findById(goalId);
  if (!goal) throw new AppError(404, 'Travel goal not found', 'NOT_FOUND');
  if (['cancelled', 'refunded'].includes(goal.bookingStatus)) {
    throw new AppError(409, 'Cannot contribute to a cancelled or refunded travel goal', 'GOAL_CLOSED');
  }

  const isConfirmed = data.isConfirmed !== undefined ? Boolean(data.isConfirmed) : true;
  const isEligible = data.isEligible !== undefined ? Boolean(data.isEligible) : true;
  const status = (data.status as string) || (isConfirmed ? 'completed' : 'pending');

  const contrib = await TravelContribution.create({
    ...data,
    contributionCode: generateCode('TCT'),
    travelGoalId: goal._id,
    weddingId: goal.weddingId,
    status,
    isConfirmed,
    isEligible,
  });

  if (status === 'completed' && isConfirmed && isEligible) {
    await postFinancialLedgerEntry({
      weddingId: goal.weddingId,
      familySide: contrib.familySide,
      accountType: 'escrow_clearing',
      entityId: goal._id,
      entryType: 'credit',
      category: 'travel_contribution',
      amount: contrib.amount,
      referenceModel: 'TravelContribution',
      referenceId: contrib._id,
      description: `Confirmed travel sponsorship (${contrib.contributionCode})`,
      createdBy: req.user?.id,
    });
  }

  const recalc = await recalculateTravelGoalConfirmedBalance(goalId);
  await recordAuditLog({
    req,
    action: 'TRAVEL_CONTRIBUTION_RECORDED',
    module: 'travel',
    recordId: String(contrib._id),
    newValues: { contributionCode: contrib.contributionCode, amount: contrib.amount, isConfirmed, isEligible },
  });

  return { contribution: contrib, ...recalc };
}

export async function updateTravelBookingStatus(
  goalId: string,
  input: { bookingStatus: 'booking_requested' | 'confirmed' | 'cancelled' | 'refunded'; bookingReference?: string; cancellationReason?: string },
  req: Request
) {
  const goal = await TravelGoal.findById(goalId);
  if (!goal) throw new AppError(404, 'Travel goal not found', 'NOT_FOUND');

  const prev = goal.bookingStatus;
  goal.bookingStatus = input.bookingStatus;
  if (input.bookingReference) goal.bookingReference = input.bookingReference;
  if (input.bookingStatus === 'booking_requested') goal.bookedAt = new Date();
  if (input.bookingStatus === 'confirmed') goal.confirmedAt = new Date();
  if (input.bookingStatus === 'cancelled') {
    goal.cancelledAt = new Date();
    goal.cancellationReason = input.cancellationReason;
  }
  await goal.save();

  await recordAuditLog({
    req,
    action: 'TRAVEL_BOOKING_STATUS_UPDATED',
    module: 'travel',
    recordId: goalId,
    previousValues: { bookingStatus: prev },
    newValues: { bookingStatus: goal.bookingStatus, bookingReference: goal.bookingReference },
    reason: input.cancellationReason,
  });

  return {
    ...goal.toObject(),
    remainingAmount: Math.max(0, goal.targetAmount - goal.confirmedEligibleAmount),
  };
}

export async function listTravelContributions(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.travelGoalId) filter.travelGoalId = String(query.travelGoalId);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  return paginateQuery(TravelContribution, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: 'contributedAt',
    sortOrder: 'desc',
    allowedSortFields: ['contributedAt', 'amount'],
  });
}
