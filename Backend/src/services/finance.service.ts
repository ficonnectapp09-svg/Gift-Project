import { Request } from 'express';
import {
  CommissionRule,
  FinancialLedgerEntry,
  GiftContribution,
  MoiTransaction,
  OrganizerCommission,
  PaymentTransaction,
  PlatformFeeRule,
  ReconciliationRecord,
  RefundRequest,
  SettlementRecord,
  SettlementRequest,
  TravelContribution,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { verifyWebhookSignature } from '../utils/cryptoTokens.js';
import { paginateQuery } from '../utils/pagination.js';
import { getEnv } from '../config/env.js';
import { recordAuditLog } from './audit.service.js';
import { calculatePlatformFee, postFinancialLedgerEntry } from './finance.helper.js';
import { recalculateGiftRegistryTotal } from './gifts.service.js';
import { notifyAndBroadcastVerifiedContribution } from './realtime.service.js';
import { recalculateTravelGoalConfirmedBalance } from './travel.service.js';

export async function getFinanceOverview() {
  const [
    ledgerSummary,
    bankPayoutSummary,
    pendingSettlementRequests,
    pendingRefunds,
    recentReconciliations,
  ] = await Promise.all([
    FinancialLedgerEntry.aggregate([
      {
        $group: {
          _id: { accountType: '$accountType', entryType: '$entryType' },
          total: { $sum: '$amount' },
        },
      },
    ]),
    SettlementRecord.aggregate([
      {
        $group: {
          _id: '$payoutExecutionStatus',
          total: { $sum: '$netPayoutAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    SettlementRequest.aggregate([
      { $match: { status: { $in: ['pending', 'under_review', 'approved'] } } },
      { $group: { _id: null, total: { $sum: '$netPayableAmount' }, count: { $sum: 1 } } },
    ]),
    RefundRequest.aggregate([
      { $match: { status: { $in: ['pending', 'approved', 'processing'] } } },
      { $group: { _id: null, total: { $sum: '$refundAmount' }, count: { $sum: 1 } } },
    ]),
    ReconciliationRecord.find({}).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const getNetAccountBalance = (acc: string) => {
    const cr = ledgerSummary.find((x) => x._id.accountType === acc && x._id.entryType === 'credit')?.total ?? 0;
    const dr = ledgerSummary.find((x) => x._id.accountType === acc && x._id.entryType === 'debit')?.total ?? 0;
    return Math.round((cr - dr) * 100) / 100;
  };

  return {
    internalLedgerBalances: {
      platformRevenue: getNetAccountBalance('platform_revenue'),
      familyPayableBalance: getNetAccountBalance('family_payable'),
      organizerPayableBalance: getNetAccountBalance('organizer_payable'),
      vendorPayableBalance: getNetAccountBalance('vendor_payable'),
      escrowClearingBalance: getNetAccountBalance('escrow_clearing'),
      note: 'Internal ledger balances are accounting liabilities only and do NOT represent completed bank payouts.',
    },
    bankPayouts: {
      confirmedTotal:
        bankPayoutSummary.find((b) => b._id === 'bank_payout_confirmed')?.total ?? 0,
      confirmedCount:
        bankPayoutSummary.find((b) => b._id === 'bank_payout_confirmed')?.count ?? 0,
      processingTotal:
        bankPayoutSummary.find((b) => b._id === 'processing_with_bank')?.total ?? 0,
      pendingTransferTotal:
        bankPayoutSummary.find((b) => b._id === 'pending_bank_transfer')?.total ?? 0,
    },
    pendingSettlementRequests: pendingSettlementRequests[0] ?? { total: 0, count: 0 },
    pendingRefunds: pendingRefunds[0] ?? { total: 0, count: 0 },
    recentReconciliations,
  };
}

export async function listCommissionRules() {
  return CommissionRule.find({}).sort({ isDefault: -1, createdAt: -1 }).lean();
}

export async function createCommissionRule(data: Record<string, unknown>, req: Request) {
  const rule = await CommissionRule.create({
    ...data,
    ruleCode: data.ruleCode || generateCode('CMR'),
    createdBy: req.user?.id,
  });
  await recordAuditLog({ req, action: 'COMMISSION_RULE_CREATED', module: 'finance', recordId: String(rule._id), newValues: data });
  return rule;
}

export async function listPlatformFeeRules() {
  return PlatformFeeRule.find({}).sort({ createdAt: -1 }).lean();
}

export async function createPlatformFeeRule(data: Record<string, unknown>, req: Request) {
  const rule = await PlatformFeeRule.create({
    ...data,
    ruleCode: data.ruleCode || generateCode('PFR'),
    createdBy: req.user?.id,
  });
  await recordAuditLog({ req, action: 'PLATFORM_FEE_RULE_CREATED', module: 'finance', recordId: String(rule._id), newValues: data });
  return rule;
}

export async function handleVerifiedPaymentWebhook(
  provider: 'razorpay' | 'stripe',
  rawBody: Buffer,
  signatureHeader: string,
  payload: Record<string, unknown>
) {
  const env = getEnv();
  const webhookSecret =
    provider === 'razorpay' ? env.RAZORPAY_WEBHOOK_SECRET : env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new AppError(503, `${provider} webhook secret is not configured`, 'WEBHOOK_SECRET_UNCONFIGURED');
  }

  const valid = verifyWebhookSignature(provider, rawBody, signatureHeader, webhookSecret);
  if (!valid) {
    throw new AppError(401, 'Webhook cryptographic signature verification failed', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const eventId = String(payload.id || payload.event_id || generateCode('EVT'));
  const existingEvent = await PaymentTransaction.findOne({ webhookEventId: eventId }).lean();
  if (existingEvent) {
    return { idempotentDuplicate: true, paymentTransaction: existingEvent };
  }

  const providerPaymentId = String(payload.paymentId || payload.providerPaymentId || generateCode('PAYID'));
  const providerOrderId = payload.orderId ? String(payload.orderId) : undefined;
  const grossAmount = Number(payload.amount || 0);
  const sourceModule = (payload.sourceModule as 'moi_transaction' | 'gift_contribution' | 'travel_contribution') || 'moi_transaction';
  const feeCalc = await calculatePlatformFee(grossAmount, sourceModule);

  const existingOrderPayment = providerOrderId
    ? await PaymentTransaction.findOne({ providerOrderId })
    : null;

  const payment = existingOrderPayment
    ? await PaymentTransaction.findByIdAndUpdate(
        existingOrderPayment._id,
        {
          providerPaymentId,
          providerSignature: signatureHeader,
          webhookEventId: eventId,
          webhookVerified: true,
          platformFeeAmount: feeCalc.feeAmount,
          taxAmount: feeCalc.taxAmount,
          netAmount: feeCalc.netAmount,
          status: 'completed',
          rawPayload: payload,
          verifiedAt: new Date(),
        },
        { new: true }
      )
    : await PaymentTransaction.create({
        paymentCode: generateCode('PAY'),
        weddingId: payload.weddingId as string | undefined,
        familySide: payload.familySide as 'bride' | 'groom' | undefined,
        sourceModule,
        sourceRecordId: payload.sourceRecordId as string | undefined,
        provider,
        providerOrderId,
        providerPaymentId,
        providerSignature: signatureHeader,
        webhookEventId: eventId,
        webhookVerified: true,
        grossAmount,
        platformFeeAmount: feeCalc.feeAmount,
        taxAmount: feeCalc.taxAmount,
        netAmount: feeCalc.netAmount,
        status: 'completed',
        rawPayload: payload,
        verifiedAt: new Date(),
      });

  const resolvedSourceId = (payload.sourceRecordId as string | undefined) || (payment?.sourceRecordId ? String(payment.sourceRecordId) : undefined);
  const resolvedSourceModule = payment?.sourceModule || sourceModule;

  if (resolvedSourceId && resolvedSourceModule === 'moi_transaction') {
    const moi = await MoiTransaction.findByIdAndUpdate(
      resolvedSourceId,
      { transactionStatus: 'completed', providerReference: providerPaymentId, paymentTransactionId: payment?._id },
      { new: true }
    );
    await notifyAndBroadcastVerifiedContribution({
      weddingId: payment?.weddingId ? String(payment.weddingId) : undefined,
      familySide: payment?.familySide || undefined,
      sourceModule: resolvedSourceModule,
      sourceRecordId: resolvedSourceId,
      amount: payment?.grossAmount || grossAmount,
      transactionId: moi?.transactionId || payment?.paymentCode || providerPaymentId,
      contributorUserId: moi?.contributorUserId ? String(moi.contributorUserId) : undefined,
      contributorName: moi?.contributorName,
    });
  } else if (resolvedSourceId && resolvedSourceModule === 'gift_contribution') {
    const gc = await GiftContribution.findByIdAndUpdate(
      resolvedSourceId,
      { status: 'completed', providerReference: providerPaymentId, paymentTransactionId: payment?._id },
      { new: true }
    );
    if (gc?.registryId) {
      await recalculateGiftRegistryTotal(String(gc.registryId));
    }
    await notifyAndBroadcastVerifiedContribution({
      weddingId: payment?.weddingId ? String(payment.weddingId) : undefined,
      familySide: payment?.familySide || undefined,
      sourceModule: resolvedSourceModule,
      sourceRecordId: resolvedSourceId,
      amount: payment?.grossAmount || grossAmount,
      transactionId: gc?.contributionCode || payment?.paymentCode || providerPaymentId,
      contributorUserId: gc?.contributorUserId ? String(gc.contributorUserId) : undefined,
      contributorName: gc?.contributorName,
    });
  } else if (resolvedSourceId && resolvedSourceModule === 'travel_contribution') {
    const tc = await TravelContribution.findByIdAndUpdate(
      resolvedSourceId,
      { status: 'completed', isConfirmed: true, providerReference: providerPaymentId, paymentTransactionId: payment?._id },
      { new: true }
    );
    if (tc?.travelGoalId) {
      await recalculateTravelGoalConfirmedBalance(String(tc.travelGoalId));
    }
    await notifyAndBroadcastVerifiedContribution({
      weddingId: payment?.weddingId ? String(payment.weddingId) : undefined,
      familySide: payment?.familySide || undefined,
      sourceModule: resolvedSourceModule,
      sourceRecordId: resolvedSourceId,
      amount: payment?.grossAmount || grossAmount,
      transactionId: tc?.contributionCode || payment?.paymentCode || providerPaymentId,
      contributorUserId: tc?.contributorUserId ? String(tc.contributorUserId) : undefined,
      contributorName: tc?.contributorName,
    });
  }

  return { idempotentDuplicate: false, paymentTransaction: payment };
}

export async function listSettlementRequests(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.beneficiaryType && query.beneficiaryType !== 'all') filter.beneficiaryType = String(query.beneficiaryType);
  return paginateQuery(SettlementRequest, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function createSettlementRequest(data: Record<string, unknown>, req: Request) {
  const requestedAmount = Number(data.requestedAmount);
  const feeCalc = await calculatePlatformFee(requestedAmount, 'settlement');
  const reqDoc = await SettlementRequest.create({
    ...data,
    requestCode: generateCode('SRQ'),
    platformFeeDeducted: feeCalc.feeAmount,
    taxDeducted: feeCalc.taxAmount,
    netPayableAmount: feeCalc.netAmount,
    requestedBy: req.user?.id,
  });

  await recordAuditLog({ req, action: 'SETTLEMENT_REQUEST_CREATED', module: 'finance', recordId: String(reqDoc._id), newValues: { requestCode: reqDoc.requestCode, netPayableAmount: reqDoc.netPayableAmount } });
  return reqDoc;
}

export async function reviewSettlementRequest(
  id: string,
  decision: { status: 'approved' | 'rejected'; rejectionReason?: string; payoutMode?: string },
  req: Request
) {
  const sReq = await SettlementRequest.findById(id);
  if (!sReq) throw new AppError(404, 'Settlement request not found', 'NOT_FOUND');
  if (sReq.status === 'settled') throw new AppError(409, 'Settlement request is already settled', 'ALREADY_SETTLED');

  sReq.status = decision.status;
  sReq.reviewedBy = req.user?.id as never;
  sReq.reviewedAt = new Date();
  sReq.rejectionReason = decision.rejectionReason;
  await sReq.save();

  let settlementRecord = null;
  if (decision.status === 'approved') {
    settlementRecord = await SettlementRecord.create({
      settlementCode: generateCode('STL'),
      settlementRequestId: sReq._id,
      beneficiaryType: sReq.beneficiaryType,
      beneficiaryId: sReq.beneficiaryId,
      weddingId: sReq.weddingId,
      familySide: sReq.familySide,
      grossAmount: sReq.requestedAmount,
      feeAmount: sReq.platformFeeDeducted,
      taxAmount: sReq.taxDeducted,
      netPayoutAmount: sReq.netPayableAmount,
      payoutMode: (decision.payoutMode as 'neft') || 'neft',
      payoutExecutionStatus: 'pending_bank_transfer',
      processedBy: req.user?.id,
    });
  }

  await recordAuditLog({
    req,
    action: 'SETTLEMENT_REQUEST_REVIEWED',
    module: 'finance',
    recordId: id,
    newValues: { status: decision.status, settlementRecordId: settlementRecord ? String(settlementRecord._id) : null },
    reason: decision.rejectionReason,
  });

  return { settlementRequest: sReq, settlementRecord };
}

export async function confirmBankPayout(
  settlementRecordId: string,
  input: {
    payoutExecutionStatus: 'processing_with_bank' | 'bank_payout_confirmed' | 'failed';
    bankUtrOrProviderPayoutId?: string;
    failureReason?: string;
    remarks?: string;
  },
  req: Request
) {
  const record = await SettlementRecord.findById(settlementRecordId);
  if (!record) throw new AppError(404, 'Settlement record not found', 'NOT_FOUND');

  if (input.payoutExecutionStatus === 'bank_payout_confirmed' && !input.bankUtrOrProviderPayoutId?.trim()) {
    throw new AppError(
      400,
      'Bank UTR or payment provider payout ID is strictly required before confirming a completed bank payout',
      'UTR_REQUIRED'
    );
  }

  record.payoutExecutionStatus = input.payoutExecutionStatus;
  if (input.bankUtrOrProviderPayoutId) record.bankUtrOrProviderPayoutId = input.bankUtrOrProviderPayoutId.trim();
  if (input.failureReason) record.failureReason = input.failureReason;
  if (input.remarks) record.remarks = input.remarks;

  if (input.payoutExecutionStatus === 'bank_payout_confirmed') {
    record.bankConfirmedAt = new Date();
    if (record.settlementRequestId) {
      await SettlementRequest.findByIdAndUpdate(record.settlementRequestId, { status: 'settled' });
    }
    if (record.beneficiaryType === 'organizer') {
      await OrganizerCommission.updateMany(
        { organizerId: record.beneficiaryId, settlementStatus: { $ne: 'settled' } },
        { settlementStatus: 'settled', settlementRecordId: record._id }
      );
    }

    const accountType =
      record.beneficiaryType === 'organizer'
        ? 'organizer_payable'
        : record.beneficiaryType === 'vendor'
        ? 'vendor_payable'
        : 'family_payable';

    await postFinancialLedgerEntry({
      weddingId: record.weddingId,
      familySide: record.familySide,
      accountType,
      entityId: record.beneficiaryId,
      entryType: 'debit',
      category: 'settlement_payout',
      amount: record.netPayoutAmount,
      referenceModel: 'SettlementRecord',
      referenceId: record._id,
      description: `Confirmed bank payout ${record.settlementCode} (UTR: ${record.bankUtrOrProviderPayoutId})`,
      isSettledInBank: true,
      createdBy: req.user?.id,
    });
  }

  await record.save();
  await recordAuditLog({
    req,
    action: 'SETTLEMENT_BANK_PAYOUT_UPDATED',
    module: 'finance',
    recordId: settlementRecordId,
    newValues: input,
    reason: input.remarks || input.failureReason,
  });

  return record;
}

export async function listSettlementRecords(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.payoutExecutionStatus && query.payoutExecutionStatus !== 'all') {
    filter.payoutExecutionStatus = String(query.payoutExecutionStatus);
  }
  return paginateQuery(SettlementRecord, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function listRefundRequests(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  return paginateQuery(RefundRequest, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function createRefundRequest(data: Record<string, unknown>, req: Request) {
  const refund = await RefundRequest.create({
    ...data,
    refundCode: generateCode('RFD'),
    requestedBy: req.user?.id,
  });

  if (refund.sourceModule === 'moi_transaction') {
    await MoiTransaction.findByIdAndUpdate(refund.sourceRecordId, { refundStatus: 'requested' });
  } else if (refund.sourceModule === 'gift_contribution') {
    await GiftContribution.findByIdAndUpdate(refund.sourceRecordId, { refundStatus: 'requested' });
  } else if (refund.sourceModule === 'travel_contribution') {
    await TravelContribution.findByIdAndUpdate(refund.sourceRecordId, { refundStatus: 'requested' });
  }

  await recordAuditLog({
    req,
    action: 'REFUND_REQUEST_CREATED',
    module: 'finance',
    recordId: String(refund._id),
    newValues: { refundCode: refund.refundCode, refundAmount: refund.refundAmount },
    reason: refund.reason,
  });
  return refund;
}

export async function processRefundRequest(
  id: string,
  decision: { status: 'approved' | 'refunded' | 'rejected'; providerRefundId?: string; rejectionReason?: string },
  req: Request
) {
  const refund = await RefundRequest.findById(id);
  if (!refund) throw new AppError(404, 'Refund request not found', 'NOT_FOUND');
  if (refund.status === 'refunded') throw new AppError(409, 'Refund already completed', 'ALREADY_REFUNDED');

  refund.status = decision.status;
  refund.processedBy = req.user?.id as never;
  refund.processedAt = new Date();
  if (decision.providerRefundId) refund.providerRefundId = decision.providerRefundId;
  if (decision.rejectionReason) refund.rejectionReason = decision.rejectionReason;
  await refund.save();

  if (decision.status === 'refunded') {
    if (refund.sourceModule === 'moi_transaction') {
      await MoiTransaction.findByIdAndUpdate(refund.sourceRecordId, { refundStatus: 'refunded' });
    } else if (refund.sourceModule === 'gift_contribution') {
      const gc = await GiftContribution.findByIdAndUpdate(
        refund.sourceRecordId,
        { refundStatus: 'refunded', isEligible: false },
        { new: true }
      );
      if (gc) await recalculateGiftRegistryTotal(String(gc.registryId));
    } else if (refund.sourceModule === 'travel_contribution') {
      const tc = await TravelContribution.findByIdAndUpdate(
        refund.sourceRecordId,
        { refundStatus: 'refunded', isEligible: false },
        { new: true }
      );
      if (tc) await recalculateTravelGoalConfirmedBalance(String(tc.travelGoalId));
    }

    await postFinancialLedgerEntry({
      weddingId: refund.weddingId,
      familySide: refund.familySide,
      accountType: 'refund_liability',
      entryType: 'debit',
      category: 'refund',
      amount: refund.refundAmount,
      referenceModel: 'RefundRequest',
      referenceId: refund._id,
      description: `Completed refund ${refund.refundCode} (${refund.reason})`,
      isSettledInBank: true,
      createdBy: req.user?.id,
    });
  } else if (decision.status === 'rejected') {
    if (refund.sourceModule === 'moi_transaction') {
      await MoiTransaction.findByIdAndUpdate(refund.sourceRecordId, { refundStatus: 'rejected' });
    }
  }

  await recordAuditLog({
    req,
    action: 'REFUND_REQUEST_PROCESSED',
    module: 'finance',
    recordId: id,
    newValues: decision,
    reason: decision.rejectionReason || refund.reason,
  });
  return refund;
}

export async function runReconciliation(
  input: {
    weddingId?: string;
    periodStart: string;
    periodEnd: string;
    sourceChannel: 'digital_gateway' | 'cash_counter' | 'qr_collection' | 'all';
    expectedTotalAmount: number;
    resolutionNotes?: string;
  },
  req: Request
) {
  const start = new Date(input.periodStart);
  const end = new Date(input.periodEnd);
  end.setUTCHours(23, 59, 59, 999);

  const txFilter: Record<string, unknown> = {
    transactionStatus: 'completed',
    transactedAt: { $gte: start, $lte: end },
  };
  if (input.weddingId) txFilter.weddingId = input.weddingId;
  if (input.sourceChannel === 'digital_gateway') txFilter.category = 'digital';
  else if (input.sourceChannel === 'cash_counter') txFilter.category = 'cash';
  else if (input.sourceChannel === 'qr_collection') txFilter.category = 'qr';

  const txs = await MoiTransaction.find(txFilter).lean();
  const recordedTotalAmount = txs.reduce((sum, t) => sum + t.amount, 0);
  const varianceAmount = Math.round((recordedTotalAmount - input.expectedTotalAmount) * 100) / 100;
  const isMatched = Math.abs(varianceAmount) < 0.01;

  const rec = await ReconciliationRecord.create({
    reconciliationCode: generateCode('REC'),
    weddingId: input.weddingId,
    periodStart: start,
    periodEnd: end,
    sourceChannel: input.sourceChannel,
    expectedTotalAmount: input.expectedTotalAmount,
    recordedTotalAmount,
    varianceAmount,
    matchedCount: isMatched ? txs.length : 0,
    discrepancyCount: isMatched ? 0 : txs.length,
    transactionIds: txs.map((t) => t._id),
    status: isMatched ? 'matched' : 'discrepancy_flagged',
    resolutionNotes: input.resolutionNotes,
    reconciledBy: req.user?.id,
    reconciledAt: new Date(),
  });

  if (isMatched && txs.length > 0) {
    await MoiTransaction.updateMany(
      { _id: { $in: txs.map((t) => t._id) } },
      { reconciliationStatus: 'matched', reconciliationRecordId: rec._id }
    );
  }

  await recordAuditLog({
    req,
    action: 'RECONCILIATION_EXECUTED',
    module: 'finance',
    recordId: String(rec._id),
    newValues: { varianceAmount, status: rec.status },
  });
  return rec;
}

export async function listLedgerEntries(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.accountType && query.accountType !== 'all') filter.accountType = String(query.accountType);
  if (query.category && query.category !== 'all') filter.category = String(query.category);
  return paginateQuery(FinancialLedgerEntry, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: 'postedAt',
    sortOrder: 'desc',
    allowedSortFields: ['postedAt', 'amount'],
  });
}

export async function listReconciliationRecords(query: Record<string, unknown>) {
  return paginateQuery(ReconciliationRecord, {}, { page: Number(query.page), limit: Number(query.limit) });
}
