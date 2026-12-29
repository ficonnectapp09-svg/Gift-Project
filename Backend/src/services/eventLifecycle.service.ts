import { Request } from 'express';
import {
  BrideFamily,
  CollectionAssignment,
  CollectionQr,
  EventOwnerAssignment,
  GiftRegistry,
  GroomFamily,
  HostFamily,
  MoiTransaction,
  Notification,
  PaymentTransaction,
  SettlementRequest,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { recordAuditLog } from './audit.service.js';
import { emitRealtimeEvent } from './realtime.service.js';

export async function activateEventOwnerPermissions(weddingId: string) {
  const wedding = await Wedding.findById(weddingId).lean();
  if (!wedding) return;

  const assignments: Array<{ userId: string; familyId: string; familySide: 'bride' | 'groom' | 'host' }> = [];

  if (wedding.brideFamilyId) {
    const bf = await BrideFamily.findByIdAndUpdate(wedding.brideFamilyId, { $set: { approvalStatus: 'approved' } }, { new: true })
      .select('userId')
      .lean();
    const uid = bf?.userId ? String(bf.userId) : wedding.createdBy ? String(wedding.createdBy) : '';
    if (uid) assignments.push({ userId: uid, familyId: String(wedding.brideFamilyId), familySide: 'bride' });
  }
  if (wedding.groomFamilyId) {
    const gf = await GroomFamily.findByIdAndUpdate(wedding.groomFamilyId, { $set: { approvalStatus: 'approved' } }, { new: true })
      .select('userId')
      .lean();
    const uid = gf?.userId ? String(gf.userId) : wedding.createdBy ? String(wedding.createdBy) : '';
    if (uid) assignments.push({ userId: uid, familyId: String(wedding.groomFamilyId), familySide: 'groom' });
  }
  if (wedding.hostFamilyId) {
    const hf = await HostFamily.findByIdAndUpdate(wedding.hostFamilyId, { $set: { approvalStatus: 'approved' } }, { new: true })
      .select('userId')
      .lean();
    const uid = hf?.userId ? String(hf.userId) : wedding.createdBy ? String(wedding.createdBy) : '';
    if (uid) assignments.push({ userId: uid, familyId: String(wedding.hostFamilyId), familySide: 'host' });
  }

  for (const item of assignments) {
    await EventOwnerAssignment.findOneAndUpdate(
      { userId: item.userId, weddingId: wedding._id, familySide: item.familySide },
      {
        $set: {
          familyId: item.familyId,
          role: 'event_owner',
          status: 'active',
          activatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
    await Notification.create({
      notificationCode: `NTF-ACT-${Date.now().toString(36).toUpperCase()}`,
      recipientUserId: item.userId,
      channel: 'in_app',
      templateKey: 'event_owner_activated',
      title: 'Event Owner Access Activated',
      message: `${wedding.eventName} is approved! You now have access to the Gift Project Family Website & Family App.`,
      module: 'weddings',
      relatedRecordId: String(wedding._id),
      deliveryStatus: 'sent',
    }).catch(() => {});
  }
}

export async function getEventCompletionValidation(weddingId: string) {
  const [pendingDigitalCount, unacknowledgedCashCount, pendingSettlementsCount, unfulfilledGiftsCount, activeCollectorsCount] =
    await Promise.all([
      PaymentTransaction.countDocuments({ weddingId, status: 'pending' }),
      MoiTransaction.countDocuments({ weddingId, paymentMethod: 'cash', acknowledgedByFamily: false }),
      SettlementRequest.countDocuments({ weddingId, status: { $in: ['pending', 'under_review', 'approved'] } }),
      GiftRegistry.countDocuments({ weddingId, isActive: true, fulfillmentStatus: { $ne: 'fulfilled' } }),
      CollectionAssignment.countDocuments({ weddingId, status: { $in: ['assigned', 'active'] } }),
    ]);

  return {
    pendingDigitalCount,
    unacknowledgedCashCount,
    pendingSettlementsCount,
    unfulfilledGiftsCount,
    activeCollectorsCount,
  };
}

export async function completeEventLifecycle(weddingId: string, req: Request) {
  const wedding = await Wedding.findById(weddingId);
  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }

  const validation = await getEventCompletionValidation(weddingId);

  wedding.status = 'completed';
  wedding.collectionStatus = 'closed';
  wedding.reconciliationStatus = validation.unacknowledgedCashCount === 0 && validation.pendingDigitalCount === 0 ? 'reconciled' : 'pending';
  wedding.settlementStatus = validation.pendingSettlementsCount > 0 ? 'pending' : wedding.settlementStatus;
  wedding.fulfillmentStatus = validation.unfulfilledGiftsCount === 0 ? 'completed' : 'pending';
  wedding.completedAt = new Date();
  await wedding.save();

  // Close ordinary new collection activity & revoke active collectors (preserving historical references)
  await Promise.all([
    CollectionQr.updateMany(
      { weddingId: wedding._id, status: 'active' },
      { $set: { status: 'blocked', blockedAt: new Date(), blockReason: 'Event completed — collection closed' } }
    ),
    CollectionAssignment.updateMany(
      { weddingId: wedding._id, status: { $in: ['assigned', 'active'] } },
      { $set: { status: 'completed', completedAt: new Date() } }
    ),
    EventOwnerAssignment.updateMany(
      { weddingId: wedding._id, status: 'active' },
      { $set: { status: 'completed', completedAt: new Date() } }
    ),
  ]);

  // Notify owners
  const ownerAssignments = await EventOwnerAssignment.find({ weddingId: wedding._id }).lean();
  for (const oa of ownerAssignments) {
    await Notification.create({
      notificationCode: `NTF-CMP-${Date.now().toString(36).toUpperCase()}-${String(oa._id).slice(-4).toUpperCase()}`,
      recipientUserId: oa.userId,
      channel: 'in_app',
      templateKey: 'event_completed',
      title: 'Event Completed',
      message: `${wedding.eventName} is now completed. Your historical records, receipts, and settlement details remain available in My Event History.`,
      module: 'weddings',
      relatedRecordId: String(wedding._id),
      deliveryStatus: 'sent',
    }).catch(() => {});
  }

  await recordAuditLog({
    req,
    action: 'EVENT_LIFECYCLE_COMPLETED',
    module: 'weddings',
    recordId: weddingId,
    newValues: { status: 'completed', collectionStatus: 'closed', validation },
  });

  const primaryOwnerId = ownerAssignments[0]?.userId || req.user?.id;
  const remainingActiveEvents = primaryOwnerId
    ? await EventOwnerAssignment.countDocuments({ userId: primaryOwnerId, status: 'active' })
    : 0;

  const targetOwnerIds = Array.from(new Set(ownerAssignments.map((oa) => String(oa.userId)).filter(Boolean)));
  emitRealtimeEvent(
    'event:completed',
    { weddingId: String(wedding._id), status: 'completed', remainingActiveEvents },
    targetOwnerIds,
    true
  );

  return {
    wedding,
    validation,
    remainingActiveEvents,
  };
}

export async function cancelEventLifecycle(weddingId: string, req: Request) {
  const wedding = await Wedding.findById(weddingId);
  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }

  wedding.status = 'cancelled';
  wedding.collectionStatus = 'closed';
  await wedding.save();

  await Promise.all([
    CollectionQr.updateMany(
      { weddingId: wedding._id, status: 'active' },
      { $set: { status: 'blocked', blockedAt: new Date(), blockReason: 'Event cancelled' } }
    ),
    CollectionAssignment.updateMany(
      { weddingId: wedding._id, status: { $in: ['assigned', 'active'] } },
      { $set: { status: 'revoked', completedAt: new Date() } }
    ),
    EventOwnerAssignment.updateMany(
      { weddingId: wedding._id, status: { $in: ['pending', 'active'] } },
      { $set: { status: 'cancelled', completedAt: new Date() } }
    ),
  ]);

  await recordAuditLog({
    req,
    action: 'EVENT_LIFECYCLE_CANCELLED',
    module: 'weddings',
    recordId: weddingId,
    newValues: { status: 'cancelled', collectionStatus: 'closed' },
  });

  return wedding;
}
