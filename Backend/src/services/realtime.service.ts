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

export function registerSseClient(id: string, userId: string, userType: string, res: Response) {
  clients.set(id, { id, userId, userType, res });
  res.on('close', () => {
    clients.delete(id);
  });
}

export function emitRealtimeEvent(
  eventName: string,
  payload: Record<string, unknown>,
  targetUserIds?: string[],
  includeAdmins = false
) {
  const dataStr = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients.values()) {
    const targeted =
      (targetUserIds && targetUserIds.includes(client.userId)) ||
      (includeAdmins && client.userType === 'admin');
    if (targeted) {
      try {
        client.res.write(dataStr);
      } catch {
        clients.delete(client.id);
      }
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

    if (wedding?.brideFamilyId) {
      const bf = await BrideFamily.findById(wedding.brideFamilyId).select('userId').lean();
      if (bf?.userId) targetUserIds.add(String(bf.userId));
    }
    if (wedding?.groomFamilyId) {
      const gf = await GroomFamily.findById(wedding.groomFamilyId).select('userId').lean();
      if (gf?.userId) targetUserIds.add(String(gf.userId));
    }
    if (wedding?.hostFamilyId) {
      const hf = await HostFamily.findById(wedding.hostFamilyId).select('userId').lean();
      if (hf?.userId) targetUserIds.add(String(hf.userId));
    }
    if (wedding?.organizerId) {
      const org = await Organizer.findById(wedding.organizerId).select('userId').lean();
      if (org?.userId) targetUserIds.add(String(org.userId));
    }

    const admins = await User.find({ userType: 'admin', status: 'active' }).select('_id').limit(5).lean();
    for (const adm of admins) targetUserIds.add(String(adm._id));

    for (const uid of targetUserIds) {
      const isContributor = uid === contributorUserId;
      await dispatchNotificationMessage({
        recipientUserId: uid,
        channel: 'in_app',
        title: isContributor ? 'Gift Contribution Confirmed' : 'New Verified Gift Received',
        message: isContributor
          ? `Your contribution of ₹${amount.toLocaleString('en-IN')} (${transactionId}) is confirmed.`
          : `${contributorName || 'A contributor'} contributed ₹${amount.toLocaleString('en-IN')} (${transactionId}) to ${wedding?.eventName || 'your event'}.`,
        module: sourceModule,
        relatedRecordId: sourceRecordId,
      }).catch(() => {});
    }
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
