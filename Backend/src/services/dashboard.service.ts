import {
  BrideFamily,
  FinancialLedgerEntry,
  GiftContribution,
  GroomFamily,
  Guest,
  MoiCard,
  MoiTransaction,
  Organizer,
  OrganizerCommission,
  PaymentTransaction,
  RefundRequest,
  SettlementRequest,
  TravelContribution,
  Wedding,
} from '../models/index.js';
import { buildDateRangeFilter } from '../validators/common.validator.js';

export interface DashboardQueryFilters {
  startDate?: string;
  endDate?: string;
  status?: string;
}

export async function getDashboardSummary(filters: DashboardQueryFilters) {
  const createdRange = buildDateRangeFilter(filters.startDate, filters.endDate, 'createdAt');
  const transactedRange = buildDateRangeFilter(filters.startDate, filters.endDate, 'transactedAt');
  const contributedRange = buildDateRangeFilter(filters.startDate, filters.endDate, 'contributedAt');
  const postedRange = buildDateRangeFilter(filters.startDate, filters.endDate, 'postedAt');

  const weddingFilter: Record<string, unknown> = { isArchived: false, ...createdRange };
  if (filters.status && filters.status !== 'all') {
    weddingFilter.status = filters.status;
  }

  const now = new Date();

  const [
    totalWeddings,
    upcomingWeddings,
    completedWeddings,
    pendingWeddings,
    pendingOrganizers,
    pendingBrideFamilies,
    pendingGroomFamilies,
    brideFamiliesCount,
    groomFamiliesCount,
    totalOrganizers,
    totalGuests,
    moiCardsIssued,
    digitalMoiAgg,
    cashMoiAgg,
    giftContribAgg,
    travelContribAgg,
    successfulPaymentsCount,
    pendingSettlementsAgg,
    platformRevenueAgg,
    organizerCommissionAgg,
    pendingRefundsAgg,
    weddingTrendsAgg,
    moiTrendsAgg,
    onlineVsOfflineAgg,
    paymentTrendsAgg,
    platformRevenueTrendsAgg,
    organizerPerfAgg,
    giftDistAgg,
    travelProgressAgg,
  ] = await Promise.all([
    Wedding.countDocuments(weddingFilter),
    Wedding.countDocuments({
      isArchived: false,
      weddingDate: { $gte: now },
      status: { $in: ['approved', 'upcoming'] },
      ...createdRange,
    }),
    Wedding.countDocuments({ isArchived: false, status: 'completed', ...createdRange }),
    Wedding.countDocuments({ isArchived: false, status: 'pending_approval', ...createdRange }),
    Organizer.countDocuments({ approvalStatus: 'pending', ...createdRange }),
    BrideFamily.countDocuments({ approvalStatus: 'pending', ...createdRange }),
    GroomFamily.countDocuments({ approvalStatus: 'pending', ...createdRange }),
    BrideFamily.countDocuments(createdRange),
    GroomFamily.countDocuments(createdRange),
    Organizer.countDocuments(createdRange),
    Guest.countDocuments({ isArchived: false, ...createdRange }),
    MoiCard.countDocuments({ status: { $in: ['issued', 'active'] }, ...createdRange }),
    MoiTransaction.aggregate([
      {
        $match: {
          transactionStatus: 'completed',
          refundStatus: { $ne: 'refunded' },
          category: { $in: ['digital', 'qr'] },
          ...transactedRange,
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    MoiTransaction.aggregate([
      {
        $match: {
          transactionStatus: 'completed',
          refundStatus: { $ne: 'refunded' },
          category: { $in: ['cash', 'physical'] },
          ...transactedRange,
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    GiftContribution.aggregate([
      {
        $match: {
          status: 'completed',
          refundStatus: { $ne: 'refunded' },
          isEligible: true,
          ...contributedRange,
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    TravelContribution.aggregate([
      {
        $match: {
          status: 'completed',
          isConfirmed: true,
          isEligible: true,
          refundStatus: { $ne: 'refunded' },
          ...contributedRange,
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    PaymentTransaction.countDocuments({ status: 'completed', ...createdRange }),
    SettlementRequest.aggregate([
      { $match: { status: { $in: ['pending', 'under_review', 'approved'] }, ...createdRange } },
      { $group: { _id: null, total: { $sum: '$netPayableAmount' }, count: { $sum: 1 } } },
    ]),
    FinancialLedgerEntry.aggregate([
      {
        $match: {
          accountType: 'platform_revenue',
          entryType: 'credit',
          ...postedRange,
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    OrganizerCommission.aggregate([
      {
        $match: {
          eligibilityStatus: { $in: ['eligible', 'approved'] },
          settlementStatus: { $ne: 'settled' },
          ...createdRange,
        },
      },
      { $group: { _id: null, total: { $sum: '$calculatedAmount' }, count: { $sum: 1 } } },
    ]),
    RefundRequest.aggregate([
      { $match: { status: { $in: ['pending', 'approved', 'processing'] }, ...createdRange } },
      { $group: { _id: null, total: { $sum: '$refundAmount' }, count: { $sum: 1 } } },
    ]),
    // Chart 1: Wedding registration trends
    Wedding.aggregate([
      { $match: weddingFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          weddings: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', weddings: 1 } },
    ]),
    // Chart 2: Moi collection trends
    MoiTransaction.aggregate([
      { $match: { transactionStatus: 'completed', refundStatus: { $ne: 'refunded' }, ...transactedRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$transactedAt' } },
          totalAmount: { $sum: '$amount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', totalAmount: 1, transactions: 1 } },
    ]),
    // Chart 3: Online vs offline contributions
    MoiTransaction.aggregate([
      { $match: { transactionStatus: 'completed', refundStatus: { $ne: 'refunded' }, ...transactedRange } },
      {
        $group: {
          _id: {
            $cond: [{ $in: ['$category', ['digital', 'qr']] }, 'Online', 'Offline'],
          },
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, channel: '$_id', amount: 1, count: 1 } },
    ]),
    // Chart 4: Payment trends
    PaymentTransaction.aggregate([
      { $match: { status: 'completed', ...createdRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          grossAmount: { $sum: '$grossAmount' },
          netAmount: { $sum: '$netAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', grossAmount: 1, netAmount: 1, count: 1 } },
    ]),
    // Chart 5: Platform revenue trends
    FinancialLedgerEntry.aggregate([
      { $match: { accountType: 'platform_revenue', entryType: 'credit', ...postedRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$postedAt' } },
          revenue: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', revenue: 1 } },
    ]),
    // Chart 6: Organizer performance
    OrganizerCommission.aggregate([
      { $match: createdRange },
      {
        $group: {
          _id: '$organizerId',
          totalCommission: { $sum: '$calculatedAmount' },
          referredVolume: { $sum: '$basisAmount' },
          weddingsCount: { $sum: 1 },
        },
      },
      { $sort: { totalCommission: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: 'organizers',
          localField: '_id',
          foreignField: '_id',
          as: 'organizer',
        },
      },
      { $unwind: { path: '$organizer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          organizerId: '$_id',
          organizerName: { $ifNull: ['$organizer.fullName', 'Unknown Organizer'] },
          totalCommission: 1,
          referredVolume: 1,
          weddingsCount: 1,
        },
      },
    ]),
    // Chart 7: Gift distribution by category
    GiftContribution.aggregate([
      { $match: { status: 'completed', refundStatus: { $ne: 'refunded' }, ...contributedRange } },
      {
        $lookup: {
          from: 'gift_registry',
          localField: 'registryId',
          foreignField: '_id',
          as: 'registry',
        },
      },
      { $unwind: { path: '$registry', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'gift_categories',
          localField: 'registry.categoryId',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$category.name', 'General'] },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, category: '$_id', totalAmount: 1, count: 1 } },
    ]),
    // Chart 8: Travel sponsorship progress by type
    TravelContribution.aggregate([
      {
        $match: {
          status: 'completed',
          isConfirmed: true,
          isEligible: true,
          refundStatus: { $ne: 'refunded' },
          ...contributedRange,
        },
      },
      {
        $lookup: {
          from: 'travel_goals',
          localField: 'travelGoalId',
          foreignField: '_id',
          as: 'goal',
        },
      },
      { $unwind: { path: '$goal', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$goal.travelType', 'other'] },
          confirmedAmount: { $sum: '$amount' },
          targetAmount: { $sum: { $ifNull: ['$goal.targetAmount', 0] } },
          contributions: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          travelType: '$_id',
          confirmedAmount: 1,
          targetAmount: 1,
          contributions: 1,
        },
      },
    ]),
  ]);

  return {
    kpis: {
      totalWeddings,
      upcomingWeddings,
      completedWeddings,
      pendingApprovals: pendingWeddings + pendingOrganizers + pendingBrideFamilies + pendingGroomFamilies,
      pendingApprovalsBreakdown: {
        weddings: pendingWeddings,
        organizers: pendingOrganizers,
        brideFamilies: pendingBrideFamilies,
        groomFamilies: pendingGroomFamilies,
      },
      totalFamilies: brideFamiliesCount + groomFamiliesCount,
      brideFamiliesCount,
      groomFamiliesCount,
      totalOrganizers,
      totalGuests,
      moiCardsIssued,
      totalDigitalMoi: digitalMoiAgg[0]?.total ?? 0,
      totalCashMoiRecorded: cashMoiAgg[0]?.total ?? 0,
      giftContributions: giftContribAgg[0]?.total ?? 0,
      travelSponsorship: travelContribAgg[0]?.total ?? 0,
      successfulPayments: successfulPaymentsCount,
      pendingSettlements: pendingSettlementsAgg[0]?.total ?? 0,
      pendingSettlementsCount: pendingSettlementsAgg[0]?.count ?? 0,
      platformRevenue: platformRevenueAgg[0]?.total ?? 0,
      organizerCommissionPayable: organizerCommissionAgg[0]?.total ?? 0,
      pendingRefunds: pendingRefundsAgg[0]?.total ?? 0,
      pendingRefundsCount: pendingRefundsAgg[0]?.count ?? 0,
    },
    charts: {
      weddingRegistrationTrends: weddingTrendsAgg,
      moiCollectionTrends: moiTrendsAgg,
      onlineVsOfflineContributions: onlineVsOfflineAgg,
      paymentTrends: paymentTrendsAgg,
      platformRevenueTrends: platformRevenueTrendsAgg,
      organizerPerformance: organizerPerfAgg,
      giftDistribution: giftDistAgg,
      travelSponsorshipProgress: travelProgressAgg,
    },
  };
}
