import { Request } from 'express';
import {
  CollectionExecutive,
  Guest,
  MoiCard,
  MoiTransaction,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { buildDateRangeFilter } from '../validators/common.validator.js';
import { assertFamilySideMatch, verifyFamilyBelongsToSide } from '../middleware/familyIsolation.js';
import { recordAuditLog } from './audit.service.js';
import { calculatePlatformFee, postFinancialLedgerEntry } from './finance.helper.js';
import { evaluateOrganizerCommissionForWedding } from './organizers.service.js';
import { stringifyCsv } from '../utils/exportHelpers.js';

export async function listMoiTransactions(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = {};
  if (req.user?.familySideScope) {
    filter.familySide = req.user.familySideScope;
  } else if (query.familySide && query.familySide !== 'both') {
    filter.familySide = String(query.familySide);
  }
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.category && query.category !== 'all') filter.category = String(query.category);
  if (query.paymentMethod && query.paymentMethod !== 'all') filter.paymentMethod = String(query.paymentMethod);
  if (query.status && query.status !== 'all') filter.transactionStatus = String(query.status);
  if (query.settlementStatus && query.settlementStatus !== 'all') filter.settlementStatus = String(query.settlementStatus);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ transactionId: rx }, { contributorName: rx }, { cardCode: rx }, { providerReference: rx }];
  }
  Object.assign(filter, buildDateRangeFilter(query.startDate as string, query.endDate as string, 'transactedAt'));

  return paginateQuery(
    MoiTransaction,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'transactedAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['transactedAt', 'amount', 'transactionStatus', 'createdAt'],
    },
    [
      { path: 'weddingId', select: 'weddingCode brideName groomName' },
      { path: 'guestId', select: 'guestCode fullName phone' },
      { path: 'moiCardId', select: 'cardId serialNumber' },
      { path: 'collectionExecutiveId', select: 'executiveCode fullName' },
    ]
  );
}

export async function createMoiTransaction(data: Record<string, unknown>, req: Request) {
  const familySide = data.familySide as 'bride' | 'groom';
  assertFamilySideMatch(familySide, familySide, req.user?.familySideScope);

  const wedding = await Wedding.findById(data.weddingId).lean();
  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');
  }
  if (data.familyId) {
    await verifyFamilyBelongsToSide(String(data.familyId), familySide);
  }

  let cardCode: string | undefined;
  if (data.moiCardId) {
    const card = await MoiCard.findById(data.moiCardId).lean();
    if (!card) throw new AppError(404, 'Moi card not found', 'CARD_NOT_FOUND');
    assertFamilySideMatch(card.familySide, familySide);
    cardCode = card.cardId;
  }

  if (data.guestId) {
    const guest = await Guest.findById(data.guestId).lean();
    if (!guest) throw new AppError(404, 'Guest not found', 'GUEST_NOT_FOUND');
    assertFamilySideMatch(guest.familySide, familySide);
  }

  const transactionStatus = (data.transactionStatus as string) || 'completed';
  const amount = Number(data.amount);

  const tx = await MoiTransaction.create({
    ...data,
    transactionId: generateCode('MOITXN'),
    cardCode,
    transactionStatus,
    recordedBy: req.user?.id,
    transactedAt: data.transactedAt ? new Date(String(data.transactedAt)) : new Date(),
  });

  if (transactionStatus === 'completed') {
    const feeCalc = await calculatePlatformFee(amount, 'moi_transaction');
    await postFinancialLedgerEntry({
      weddingId: tx.weddingId,
      familySide: tx.familySide,
      accountType: 'family_payable',
      entityId: tx.familyId,
      entryType: 'credit',
      category: 'moi_collection',
      amount: feeCalc.netAmount,
      referenceModel: 'MoiTransaction',
      referenceId: tx._id,
      description: `Net Moi collection credited (${tx.transactionId})`,
      createdBy: req.user?.id,
    });

    if (feeCalc.feeAmount > 0) {
      await postFinancialLedgerEntry({
        weddingId: tx.weddingId,
        familySide: tx.familySide,
        accountType: 'platform_revenue',
        entryType: 'credit',
        category: 'platform_fee',
        amount: feeCalc.feeAmount,
        referenceModel: 'MoiTransaction',
        referenceId: tx._id,
        description: `Platform fee on ${tx.transactionId}`,
        createdBy: req.user?.id,
      });
    }

    if (tx.category === 'cash' && tx.collectionExecutiveId) {
      await CollectionExecutive.findByIdAndUpdate(tx.collectionExecutiveId, {
        $inc: { totalCashCollected: amount },
      });
    }

    await evaluateOrganizerCommissionForWedding(String(tx.weddingId), req);
  }

  await recordAuditLog({
    req,
    action: 'MOI_TRANSACTION_CREATED',
    module: 'moi_transactions',
    recordId: String(tx._id),
    newValues: {
      transactionId: tx.transactionId,
      amount: tx.amount,
      familySide: tx.familySide,
      category: tx.category,
      transactionStatus: tx.transactionStatus,
    },
  });

  return tx;
}

export async function updateMoiTransactionSafely(
  id: string,
  updates: Record<string, unknown>,
  req: Request
) {
  const tx = await MoiTransaction.findById(id);
  if (!tx) throw new AppError(404, 'Moi transaction not found', 'NOT_FOUND');
  assertFamilySideMatch(tx.familySide, undefined, req.user?.familySideScope);

  // Critical financial invariant: NEVER silently edit completed financial transactions
  if (tx.transactionStatus === 'completed') {
    const immutableFields = ['amount', 'paymentMethod', 'category', 'familySide', 'weddingId', 'transactionStatus', 'providerReference'];
    const attemptedImmutable = immutableFields.filter(
      (f) => f in updates && String(updates[f]) !== String((tx as unknown as Record<string, unknown>)[f])
    );
    if (attemptedImmutable.length > 0) {
      throw new AppError(
        409,
        `Completed financial transactions are immutable. Cannot modify [${attemptedImmutable.join(', ')}]. Initiate a refund or reversal ledger entry instead.`,
        'IMMUTABLE_FINANCIAL_TRANSACTION'
      );
    }
  }

  const prev = {
    reconciliationStatus: tx.reconciliationStatus,
    acknowledgedByFamily: tx.acknowledgedByFamily,
    notes: tx.notes,
  };

  if (updates.reconciliationStatus) tx.reconciliationStatus = updates.reconciliationStatus as typeof tx.reconciliationStatus;
  if (typeof updates.acknowledgedByFamily === 'boolean') {
    tx.acknowledgedByFamily = updates.acknowledgedByFamily;
    tx.acknowledgedAt = updates.acknowledgedByFamily ? new Date() : undefined;
  }
  if (typeof updates.notes === 'string') tx.notes = updates.notes;

  await tx.save();

  await recordAuditLog({
    req,
    action: 'MOI_TRANSACTION_METADATA_UPDATED',
    module: 'moi_transactions',
    recordId: id,
    previousValues: prev,
    newValues: updates,
  });

  return tx;
}

export async function exportMoiTransactionsCsv(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = {};
  if (req.user?.familySideScope) filter.familySide = req.user.familySideScope;
  else if (query.familySide && query.familySide !== 'both') filter.familySide = String(query.familySide);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.status && query.status !== 'all') filter.transactionStatus = String(query.status);

  const items = await MoiTransaction.find(filter)
    .populate('weddingId', 'weddingCode brideName groomName')
    .sort({ transactedAt: -1 })
    .lean();

  return stringifyCsv(
    ['Transaction ID', 'Wedding', 'Family Side', 'Contributor', 'Category', 'Method', 'Amount', 'Status', 'Settlement', 'Refund', 'Date'],
    items.map((tx) => {
      const wed = tx.weddingId as unknown as { weddingCode?: string } | null;
      return [
        tx.transactionId,
        wed?.weddingCode ?? '',
        tx.familySide,
        tx.contributorName,
        tx.category,
        tx.paymentMethod,
        tx.amount,
        tx.transactionStatus,
        tx.settlementStatus,
        tx.refundStatus,
        tx.transactedAt.toISOString(),
      ];
    })
  );
}
