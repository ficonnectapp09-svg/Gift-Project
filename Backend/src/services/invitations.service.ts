import { Request } from 'express';
import { parse } from 'csv-parse/sync';
import {
  Guest,
  Invitation,
  InvitationDispatch,
  InvitationOrder,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { recordAuditLog } from './audit.service.js';
import { dispatchNotificationMessage } from './messaging.service.js';

export async function listInvitations(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.channelType && query.channelType !== 'all') filter.channelType = String(query.channelType);
  if (query.designStatus && query.designStatus !== 'all') filter.designStatus = String(query.designStatus);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ title: rx }, { invitationCode: rx }, { templateName: rx }];
  }
  return paginateQuery(Invitation, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'weddingId', select: 'weddingCode brideName groomName weddingDate venue' },
  ]);
}

export async function createInvitation(data: Record<string, unknown>, req: Request) {
  const wedding = await Wedding.findById(data.weddingId).lean();
  if (!wedding || wedding.isArchived) throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');

  const invitationCode = generateCode('INV');
  const invitation = await Invitation.create({
    ...data,
    invitationCode,
    shareSlug: data.shareSlug || invitationCode.toLowerCase(),
    createdBy: req.user?.id,
  });

  await recordAuditLog({
    req,
    action: 'INVITATION_CREATED',
    module: 'invitations',
    recordId: String(invitation._id),
    newValues: { invitationCode, channelType: invitation.channelType },
  });
  return invitation;
}

export async function approveInvitationDesign(
  id: string,
  decision: { designStatus: 'approved' | 'changes_requested' | 'pending_review'; designRemarks?: string },
  req: Request
) {
  const inv = await Invitation.findById(id);
  if (!inv) throw new AppError(404, 'Invitation not found', 'NOT_FOUND');
  const prev = inv.designStatus;
  inv.designStatus = decision.designStatus;
  inv.designRemarks = decision.designRemarks;
  if (decision.designStatus === 'approved') {
    inv.approvedBy = req.user?.id as never;
    inv.approvedAt = new Date();
  }
  await inv.save();

  await recordAuditLog({
    req,
    action: 'INVITATION_DESIGN_REVIEWED',
    module: 'invitations',
    recordId: id,
    previousValues: { designStatus: prev },
    newValues: { designStatus: inv.designStatus },
    reason: decision.designRemarks,
  });
  return inv;
}

export async function createPrintOrder(invitationId: string, data: Record<string, unknown>, req: Request) {
  const inv = await Invitation.findById(invitationId);
  if (!inv) throw new AppError(404, 'Invitation not found', 'NOT_FOUND');
  if (inv.designStatus !== 'approved') {
    throw new AppError(400, 'Invitation design must be approved before placing a print order', 'DESIGN_NOT_APPROVED');
  }

  const qty = Number(data.printQuantity);
  const unitCost = Number(data.unitCost || 0);
  const order = await InvitationOrder.create({
    ...data,
    orderCode: generateCode('PRT'),
    invitationId: inv._id,
    weddingId: inv.weddingId,
    totalCost: Math.round(qty * unitCost * 100) / 100,
    orderedBy: req.user?.id,
  });

  await recordAuditLog({
    req,
    action: 'INVITATION_PRINT_ORDER_CREATED',
    module: 'invitations',
    recordId: String(order._id),
    newValues: { orderCode: order.orderCode, printQuantity: qty },
  });
  return order;
}

export async function listPrintOrders(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.invitationId) filter.invitationId = String(query.invitationId);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  return paginateQuery(InvitationOrder, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'invitationId', select: 'invitationCode title' },
    { path: 'vendorId', select: 'businessName vendorCode' },
  ]);
}

export async function uploadBulkAddressesCsv(
  invitationId: string,
  csvBuffer: Buffer,
  defaultSide: 'bride' | 'groom',
  req: Request
) {
  const inv = await Invitation.findById(invitationId);
  if (!inv) throw new AppError(404, 'Invitation not found', 'NOT_FOUND');

  const records = parse(csvBuffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  if (records.length === 0) {
    throw new AppError(400, 'Uploaded CSV contains no rows', 'EMPTY_CSV');
  }

  const dispatchesToInsert = records.map((row) => ({
    dispatchCode: generateCode('DSP'),
    invitationId: inv._id,
    weddingId: inv.weddingId,
    familySide: (row.familySide === 'groom' || row.familySide === 'bride' ? row.familySide : defaultSide) as 'bride' | 'groom',
    recipientName: row.recipientName || row.name || 'Guest Recipient',
    recipientPhone: row.phone || row.recipientPhone || '',
    recipientEmail: row.email || row.recipientEmail || '',
    recipientAddress: row.address || row.recipientAddress || '',
    dispatchType: 'physical_courier' as const,
    channel: 'courier' as const,
    courierName: row.courierName || '',
    deliveryStatus: 'pending' as const,
  }));

  const inserted = await InvitationDispatch.insertMany(dispatchesToInsert);

  await recordAuditLog({
    req,
    action: 'INVITATION_BULK_ADDRESSES_UPLOADED',
    module: 'invitations',
    recordId: invitationId,
    newValues: { importedCount: inserted.length },
  });

  return { importedCount: inserted.length, dispatches: inserted };
}

export async function dispatchInvitation(
  invitationId: string,
  input: {
    guestId?: string;
    familySide: 'bride' | 'groom';
    recipientName: string;
    recipientPhone?: string;
    recipientEmail?: string;
    recipientAddress?: string;
    dispatchType: 'digital_share' | 'physical_courier' | 'reminder_7d' | 'reminder_4d' | 'reminder_1d' | 'reminder_0d';
    channel: 'email' | 'sms' | 'whatsapp' | 'courier' | 'share_link';
    courierName?: string;
    awbTrackingNumber?: string;
  },
  req: Request
) {
  const inv = await Invitation.findById(invitationId).populate('weddingId').lean();
  if (!inv) throw new AppError(404, 'Invitation not found', 'NOT_FOUND');
  const wedding = inv.weddingId as unknown as {
    _id: string;
    brideName: string;
    groomName: string;
    weddingDate: Date;
    venue: string;
  };

  let deliveryStatus: 'pending' | 'dispatched' | 'in_transit' | 'delivered' | 'failed' = 'dispatched';
  let providerMessageId: string | undefined;
  let failureReason: string | undefined;

  if (['email', 'sms', 'whatsapp'].includes(input.channel)) {
    const msgResp = await dispatchNotificationMessage({
      channel: input.channel as 'email' | 'sms' | 'whatsapp',
      recipientEmail: input.recipientEmail,
      recipientPhone: input.recipientPhone,
      title: `Wedding Invitation: ${wedding.brideName} & ${wedding.groomName}`,
      message: `${inv.eventMessage || 'You are cordially invited!'} Date: ${new Date(wedding.weddingDate).toDateString()} at ${wedding.venue}. Share link slug: ${inv.shareSlug}`,
      module: 'invitations',
      relatedRecordId: invitationId,
      sentBy: req.user?.id,
    });
    deliveryStatus = msgResp.deliveryStatus === 'failed' ? 'failed' : 'dispatched';
    providerMessageId = msgResp.providerResponseId;
    failureReason = msgResp.failureReason;
  }

  const dispatch = await InvitationDispatch.create({
    dispatchCode: generateCode('DSP'),
    invitationId: inv._id,
    weddingId: wedding._id,
    guestId: input.guestId,
    familySide: input.familySide,
    recipientName: input.recipientName,
    recipientPhone: input.recipientPhone,
    recipientEmail: input.recipientEmail,
    recipientAddress: input.recipientAddress,
    dispatchType: input.dispatchType,
    channel: input.channel,
    courierName: input.courierName,
    awbTrackingNumber: input.awbTrackingNumber,
    deliveryStatus,
    providerMessageId,
    failureReason,
    dispatchedAt: new Date(),
  });

  if (input.guestId) {
    await Guest.findByIdAndUpdate(input.guestId, {
      invitationStatus: deliveryStatus === 'failed' ? 'failed' : 'sent',
    });
  }

  return dispatch;
}

export async function listDispatches(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.invitationId) filter.invitationId = String(query.invitationId);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.deliveryStatus && query.deliveryStatus !== 'all') filter.deliveryStatus = String(query.deliveryStatus);
  return paginateQuery(InvitationDispatch, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function updateDispatchDeliveryStatus(
  dispatchId: string,
  input: { deliveryStatus: string; courierName?: string; awbTrackingNumber?: string },
  req: Request
) {
  const dispatch = await InvitationDispatch.findById(dispatchId);
  if (!dispatch) throw new AppError(404, 'Dispatch record not found', 'NOT_FOUND');

  dispatch.deliveryStatus = input.deliveryStatus as typeof dispatch.deliveryStatus;
  if (input.courierName) dispatch.courierName = input.courierName;
  if (input.awbTrackingNumber) dispatch.awbTrackingNumber = input.awbTrackingNumber;
  if (input.deliveryStatus === 'delivered') dispatch.deliveredAt = new Date();
  await dispatch.save();

  if (dispatch.guestId && input.deliveryStatus === 'rsvp_confirmed') {
    await Guest.findByIdAndUpdate(dispatch.guestId, { rsvpStatus: 'accepted', rsvpRespondedAt: new Date() });
  }

  await recordAuditLog({
    req,
    action: 'INVITATION_DISPATCH_UPDATED',
    module: 'invitations',
    recordId: dispatchId,
    newValues: input,
  });
  return dispatch;
}

/**
 * Evaluates and dispatches configurable wedding reminders at 7, 4, 1, and 0 days before the wedding.
 */
export async function processScheduledWeddingReminders(referenceDateInput: Date | undefined, req?: Request) {
  const refDate = referenceDateInput ?? new Date();
  const startOfRef = new Date(Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate()));

  const invitations = await Invitation.find({ 'reminderSchedule.enabled': true })
    .populate('weddingId')
    .lean();

  const results: { invitationCode: string; offsetDays: number; dispatchesCreated: number }[] = [];

  for (const inv of invitations) {
    const wedding = inv.weddingId as unknown as {
      _id: string;
      weddingDate: Date;
      status: string;
      brideName: string;
      groomName: string;
      venue: string;
    };
    if (!wedding || ['cancelled', 'rejected', 'completed'].includes(wedding.status)) {
      continue;
    }

    const wDate = new Date(wedding.weddingDate);
    const startOfWedding = new Date(Date.UTC(wDate.getUTCFullYear(), wDate.getUTCMonth(), wDate.getUTCDate()));
    const diffDays = Math.round((startOfWedding.getTime() - startOfRef.getTime()) / (24 * 60 * 60 * 1000));

    if (!inv.reminderSchedule.daysBefore.includes(diffDays)) continue;
    if (inv.reminderSchedule.dispatchedOffsets.includes(diffDays)) continue;

    const guests = await Guest.find({
      weddingId: wedding._id,
      isArchived: false,
      rsvpStatus: { $ne: 'declined' },
    }).lean();

    const dispatchType = `reminder_${diffDays}d` as 'reminder_7d' | 'reminder_4d' | 'reminder_1d' | 'reminder_0d';
    let created = 0;

    for (const guest of guests) {
      for (const ch of inv.reminderSchedule.channels) {
        const msg = await dispatchNotificationMessage({
          channel: ch,
          recipientEmail: guest.email,
          recipientPhone: guest.phone,
          title:
            diffDays === 0
              ? `Today is the Wedding of ${wedding.brideName} & ${wedding.groomName}!`
              : `Wedding Reminder (${diffDays} day(s) left): ${wedding.brideName} & ${wedding.groomName}`,
          message: `Reminder for ${guest.fullName}: ${wedding.brideName} & ${wedding.groomName} at ${wedding.venue} on ${wDate.toDateString()}.`,
          module: 'invitations',
          relatedRecordId: String(inv._id),
          sentBy: req?.user?.id,
        });

        await InvitationDispatch.create({
          dispatchCode: generateCode('REM'),
          invitationId: inv._id,
          weddingId: wedding._id,
          guestId: guest._id,
          familySide: guest.familySide,
          recipientName: guest.fullName,
          recipientPhone: guest.phone,
          recipientEmail: guest.email,
          dispatchType,
          channel: ch,
          deliveryStatus: msg.deliveryStatus === 'failed' ? 'failed' : 'dispatched',
          providerMessageId: msg.providerResponseId,
          failureReason: msg.failureReason,
          dispatchedAt: new Date(),
        });
        created += 1;
      }
    }

    await Invitation.findByIdAndUpdate(inv._id, {
      $addToSet: { 'reminderSchedule.dispatchedOffsets': diffDays },
    });

    results.push({ invitationCode: inv.invitationCode, offsetDays: diffDays, dispatchesCreated: created });
  }

  return results;
}
