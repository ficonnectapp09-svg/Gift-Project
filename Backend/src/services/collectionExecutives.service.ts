import { Request } from 'express';
import {
  CollectionAssignment,
  CollectionExecutive,
  MoiCardScan,
  MoiTransaction,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { recordAuditLog } from './audit.service.js';

export async function listCollectionExecutives(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ fullName: rx }, { executiveCode: rx }, { email: rx }, { phone: rx }];
  }
  return paginateQuery(CollectionExecutive, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function createCollectionExecutive(data: Record<string, unknown>, req: Request) {
  const exec = await CollectionExecutive.create({ ...data, executiveCode: generateCode('CEX') });
  await recordAuditLog({ req, action: 'COLLECTION_EXECUTIVE_CREATED', module: 'collection_executives', recordId: String(exec._id), newValues: { executiveCode: exec.executiveCode } });
  return exec;
}

export async function updateCollectionExecutive(id: string, data: Record<string, unknown>, req: Request) {
  const exec = await CollectionExecutive.findById(id);
  if (!exec) throw new AppError(404, 'Collection executive not found', 'NOT_FOUND');
  Object.assign(exec, data);
  await exec.save();
  await recordAuditLog({ req, action: 'COLLECTION_EXECUTIVE_UPDATED', module: 'collection_executives', recordId: id, newValues: data });
  return exec;
}

export async function listAssignments(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.executiveId) filter.executiveId = String(query.executiveId);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.acknowledgementStatus && query.acknowledgementStatus !== 'all') {
    filter.acknowledgementStatus = String(query.acknowledgementStatus);
  }
  return paginateQuery(CollectionAssignment, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'executiveId', select: 'executiveCode fullName phone status' },
    { path: 'weddingId', select: 'weddingCode brideName groomName weddingDate' },
  ]);
}

export async function assignExecutiveToWedding(data: Record<string, unknown>, req: Request) {
  const [exec, wedding] = await Promise.all([
    CollectionExecutive.findById(data.executiveId).lean(),
    Wedding.findById(data.weddingId).lean(),
  ]);
  if (!exec) throw new AppError(404, 'Collection executive not found', 'NOT_FOUND');
  if (!wedding || wedding.isArchived) throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');

  const assignment = await CollectionAssignment.create({
    ...data,
    assignmentCode: generateCode('ASN'),
    assignedBy: req.user?.id,
  });

  await recordAuditLog({
    req,
    action: 'COLLECTION_EXECUTIVE_ASSIGNED',
    module: 'collection_executives',
    recordId: String(assignment._id),
    newValues: { executiveId: data.executiveId, weddingId: data.weddingId, familySideAccess: data.familySideAccess },
  });
  return assignment;
}

export async function acknowledgeAssignmentCash(
  assignmentId: string,
  input: { cashSubmittedAmount: number; acknowledgementStatus: 'acknowledged' | 'discrepancy'; remarks?: string },
  req: Request
) {
  const assignment = await CollectionAssignment.findById(assignmentId);
  if (!assignment) throw new AppError(404, 'Collection assignment not found', 'NOT_FOUND');

  assignment.cashSubmittedAmount = input.cashSubmittedAmount;
  assignment.acknowledgementStatus = input.acknowledgementStatus;
  assignment.acknowledgedBy = req.user?.id as never;
  assignment.acknowledgedAt = new Date();
  assignment.acknowledgementRemarks = input.remarks;
  if (input.acknowledgementStatus === 'acknowledged') {
    assignment.status = 'completed';
    await CollectionExecutive.findByIdAndUpdate(assignment.executiveId, {
      $inc: { totalCashAcknowledged: input.cashSubmittedAmount },
    });
  }
  await assignment.save();

  await recordAuditLog({
    req,
    action: 'COLLECTION_CASH_ACKNOWLEDGED',
    module: 'collection_executives',
    recordId: assignmentId,
    newValues: input,
    reason: input.remarks,
  });
  return assignment;
}

export async function getExecutiveActivityAndDailyReport(executiveId: string, dateStr?: string) {
  const exec = await CollectionExecutive.findById(executiveId).lean();
  if (!exec) throw new AppError(404, 'Collection executive not found', 'NOT_FOUND');

  const dateFilter: Record<string, unknown> = {};
  if (dateStr) {
    const start = new Date(dateStr);
    const end = new Date(dateStr);
    end.setUTCHours(23, 59, 59, 999);
    dateFilter.$gte = start;
    dateFilter.$lte = end;
  }

  const [assignments, scans, cashCollections] = await Promise.all([
    CollectionAssignment.find({ executiveId }).populate('weddingId', 'weddingCode brideName groomName weddingDate').lean(),
    MoiCardScan.find({
      collectionExecutiveId: executiveId,
      ...(dateStr ? { scannedAt: dateFilter } : {}),
    })
      .sort({ scannedAt: -1 })
      .limit(100)
      .lean(),
    MoiTransaction.find({
      collectionExecutiveId: executiveId,
      ...(dateStr ? { transactedAt: dateFilter } : {}),
    })
      .populate('weddingId', 'weddingCode brideName groomName')
      .sort({ transactedAt: -1 })
      .lean(),
  ]);

  const totalCashRecorded = cashCollections
    .filter((c) => c.category === 'cash' && c.transactionStatus === 'completed')
    .reduce((sum, c) => sum + c.amount, 0);

  return {
    executive: exec,
    assignments,
    scans,
    cashCollections,
    dailySummary: {
      totalScans: scans.length,
      totalTransactions: cashCollections.length,
      totalCashRecorded,
    },
  };
}
