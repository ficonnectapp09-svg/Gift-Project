import { Response } from 'express';
import {
  BrideFamily,
  EventOwnerAssignment,
  GoldGift,
  GroomFamily,
  HostFamily,
  Organizer,
  User,
  Wedding,
} from '../models/index.js';
import { calculatePlatformFee, postFinancialLedgerEntry } from './finance.helper.js';
import { dispatchNotificationMessage } from './messaging.service.js';

interface SseClient {
  id: string;
  userId: string;
  userType: string;
  res: Response;
}

const clients = new Map<string, SseClient>();
const clientsByUser = new Map<string, Set<string>>();
const adminClientIds = new Set<string>();
const MAX_SSE_PER_USER = 5;

export function unregisterSseClient(id: string) {
  const client = clients.get(id);
  if (!client) return;
  clients.delete(id);
  adminClientIds.delete(id);
  const set = clientsByUser.get(client.userId);
  if (set) {
    set.delete(id);
    if (set.size === 0) clientsByUser.delete(client.userId);
  }
}

export function registerSseClient(id: string, userId: string, userType: string, res: Response) {
  let set = clientsByUser.get(userId);
  if (!set) {
    set = new Set<string>();
    clientsByUser.set(userId, set);
  }
  while (set.size >= MAX_SSE_PER_USER) {
    const oldestId = set.values().next().value;
    if (!oldestId) break;
    const oldClient = clients.get(oldestId);
    unregisterSseClient(oldestId);
    try {
      oldClient?.res.end();
    } catch {
      // ignore
    }
  }
  clients.set(id, { id, userId, userType, res });
  set.add(id);
  if (userType === 'admin') adminClientIds.add(id);

  const cleanup = () => unregisterSseClient(id);
  res.on('close', cleanup);
  res.on('error', cleanup);
  return cleanup;
}

export function emitRealtimeEvent(
  eventName: string,
  payload: Record<string, unknown>,
  targetUserIds?: string[],
  includeAdmins = false
) {
  const dataStr = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  const recipientClientIds = new Set<string>();
  if (targetUserIds) {
    for (const uid of targetUserIds) {
      const userClients = clientsByUser.get(uid);
      if (userClients) {
        for (const cid of userClients) recipientClientIds.add(cid);
      }
    }
  }
  if (includeAdmins) {
    for (const cid of adminClientIds) recipientClientIds.add(cid);
  }
  for (const cid of recipientClientIds) {
    const client = clients.get(cid);
    if (!client) continue;
    try {
      client.res.write(dataStr);
    } catch {
      unregisterSseClient(cid);
    }
  }
}

export async function notifyAndBroadcastVerifiedContribution(params: {
  weddingId?: string;
  familySide?: string;
  sourceModule: string;
  sourceRecordId?: string;
  amount: number;
  transactionId: string;
  contributorUserId?: string;
  contributorName?: string;
}) {
  const { weddingId, familySide, sourceModule, sourceRecordId, amount, transactionId, contributorUserId, contributorName } = params;

  try {
    const fee = await calculatePlatformFee(amount, sourceModule as 'moi_transaction' | 'gift_contribution' | 'travel_contribution');
    if (weddingId && fee.netAmount > 0) {
      await postFinancialLedgerEntry({
        weddingId,
        familySide: (familySide as 'bride' | 'groom' | 'host') || 'host',
        accountType: 'family_payable',
        entryType: 'credit',
        amount: fee.netAmount,
        category:
          sourceModule === 'gift_contribution'
            ? 'gift_contribution'
            : sourceModule === 'travel_contribution'
              ? 'travel_contribution'
              : 'moi_collection',
        referenceModel: sourceModule,
        referenceId: sourceRecordId || transactionId,
        description: `Verified contribution ${transactionId}`,
      });
    }
  } catch {
    // Non-blocking ledger entry safeguard
  }

  if (sourceRecordId && sourceModule === 'moi_transaction') {
    await GoldGift.updateMany(
      { moiTransactionId: sourceRecordId, status: 'pledged' },
      { $set: { status: 'paid' } }
    );
  }

  const targetUserIds = new Set<string>();
  if (contributorUserId) targetUserIds.add(contributorUserId);

  if (weddingId) {
    const [wedding, assignments] = await Promise.all([
      Wedding.findById(weddingId).select('eventName organizerId createdBy brideFamilyId groomFamilyId hostFamilyId').lean(),
      EventOwnerAssignment.find({ weddingId, status: 'active' }).select('userId').lean(),
    ]);

    for (const a of assignments) targetUserIds.add(String(a.userId));
    if (wedding?.createdBy) targetUserIds.add(String(wedding.createdBy));

    const [bf, gf, hf, org, admins] = await Promise.all([
      wedding?.brideFamilyId ? BrideFamily.findById(wedding.brideFamilyId).select('userId').lean() : null,
      wedding?.groomFamilyId ? GroomFamily.findById(wedding.groomFamilyId).select('userId').lean() : null,
      wedding?.hostFamilyId ? HostFamily.findById(wedding.hostFamilyId).select('userId').lean() : null,
      wedding?.organizerId ? Organizer.findById(wedding.organizerId).select('userId').lean() : null,
      User.find({ userType: 'admin', status: 'active' }).select('_id').limit(5).lean(),
    ]);

    if (bf?.userId) targetUserIds.add(String(bf.userId));
    if (gf?.userId) targetUserIds.add(String(gf.userId));
    if (hf?.userId) targetUserIds.add(String(hf.userId));
    if (org?.userId) targetUserIds.add(String(org.userId));
    for (const adm of admins) targetUserIds.add(String(adm._id));

    await Promise.allSettled(
      Array.from(targetUserIds).map((uid) => {
        const isContributor = uid === contributorUserId;
        return dispatchNotificationMessage({
          recipientUserId: uid,
          channel: 'in_app',
          title: isContributor ? 'Gift Contribution Confirmed' : 'New Verified Gift Received',
          message: isContributor
            ? `Your contribution of ₹${amount.toLocaleString('en-IN')} (${transactionId}) is confirmed.`
            : `${contributorName || 'A contributor'} contributed ₹${amount.toLocaleString('en-IN')} (${transactionId}) to ${wedding?.eventName || 'your event'}.`,
          module: sourceModule,
          relatedRecordId: sourceRecordId,
        });
      })
    );
  }

  emitRealtimeEvent(
    'contribution.verified',
    {
      weddingId,
      familySide,
      sourceModule,
      transactionId,
      amount,
      timestamp: new Date().toISOString(),
    },
    Array.from(targetUserIds),
    true
  );
}
