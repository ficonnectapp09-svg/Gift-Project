import { Request } from 'express';
import { GiftContribution, Guest, MoiTransaction, Wedding } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { assertFamilySideMatch, verifyFamilyBelongsToSide } from '../middleware/familyIsolation.js';
import { recordAuditLog } from './audit.service.js';
import { stringifyCsv } from '../utils/exportHelpers.js';

export async function listGuests(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = { isArchived: false };
  if (req.user?.familySideScope) {
    filter.familySide = req.user.familySideScope;
  } else if (query.familySide && query.familySide !== 'both') {
    filter.familySide = String(query.familySide);
  }
  if (query.weddingId) {
    filter.weddingId = String(query.weddingId);
  }
  if (query.rsvpStatus && query.rsvpStatus !== 'all') {
    filter.rsvpStatus = String(query.rsvpStatus);
  }
  if (query.invitationStatus && query.invitationStatus !== 'all') {
    filter.invitationStatus = String(query.invitationStatus);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ fullName: rx }, { phone: rx }, { email: rx }, { guestCode: rx }, { city: rx }];
  }

  return paginateQuery(
    Guest,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'fullName', 'rsvpStatus', 'invitationStatus', 'attended'],
    },
    [{ path: 'weddingId', select: 'weddingCode brideName groomName weddingDate' }]
  );
}

export async function createGuest(data: Record<string, unknown>, req: Request) {
  const familySide = data.familySide as 'bride' | 'groom';
  assertFamilySideMatch(familySide, familySide, req.user?.familySideScope);

  const wedding = await Wedding.findById(data.weddingId).lean();
  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Assigned wedding not found', 'WEDDING_NOT_FOUND');
  }
  if (data.familyId) {
    await verifyFamilyBelongsToSide(String(data.familyId), familySide);
  }

  const guest = await Guest.create({
    ...data,
    guestCode: generateCode('GST'),
  });

  await recordAuditLog({
    req,
    action: 'GUEST_CREATED',
    module: 'guests',
    recordId: String(guest._id),
    newValues: { guestCode: guest.guestCode, familySide, weddingId: String(guest.weddingId) },
  });

  return guest;
}

export async function updateGuest(id: string, data: Record<string, unknown>, req: Request) {
  const guest = await Guest.findById(id);
  if (!guest || guest.isArchived) {
    throw new AppError(404, 'Guest not found', 'NOT_FOUND');
  }
  assertFamilySideMatch(guest.familySide, data.familySide as string | undefined, req.user?.familySideScope);
  if (data.familyId) {
    await verifyFamilyBelongsToSide(String(data.familyId), (data.familySide as 'bride' | 'groom') || guest.familySide);
  }

  if (data.rsvpStatus && data.rsvpStatus !== guest.rsvpStatus) {
    guest.rsvpRespondedAt = new Date();
  }
  if (data.attended === true && !guest.attended) {
    guest.attendedAt = new Date();
  }
  Object.assign(guest, data);
  await guest.save();

  await recordAuditLog({
    req,
    action: 'GUEST_UPDATED',
    module: 'guests',
    recordId: id,
    newValues: data,
  });

  return guest;
}

export async function archiveGuest(id: string, req: Request) {
  const guest = await Guest.findById(id);
  if (!guest) throw new AppError(404, 'Guest not found', 'NOT_FOUND');
  assertFamilySideMatch(guest.familySide, undefined, req.user?.familySideScope);
  guest.isArchived = true;
  await guest.save();

  await recordAuditLog({
    req,
    action: 'GUEST_ARCHIVED',
    module: 'guests',
    recordId: id,
  });
  return guest;
}

export async function getGuestHistory(id: string, req: Request) {
  const guest = await Guest.findById(id).populate('weddingId', 'weddingCode brideName groomName').lean();
  if (!guest || guest.isArchived) throw new AppError(404, 'Guest not found', 'NOT_FOUND');
  assertFamilySideMatch(guest.familySide, undefined, req.user?.familySideScope);

  const [moiHistory, giftContributions] = await Promise.all([
    MoiTransaction.find({ guestId: id }).sort({ transactedAt: -1 }).lean(),
    GiftContribution.find({ guestId: id }).populate('registryId').sort({ contributedAt: -1 }).lean(),
  ]);
  return { guest, moiHistory, giftContributions };
}

export async function exportGuestsCsv(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = { isArchived: false };
  if (req.user?.familySideScope) {
    filter.familySide = req.user.familySideScope;
  } else if (query.familySide && query.familySide !== 'both') {
    filter.familySide = String(query.familySide);
  }
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.rsvpStatus && query.rsvpStatus !== 'all') filter.rsvpStatus = String(query.rsvpStatus);

  const guests = await Guest.find(filter)
    .populate('weddingId', 'weddingCode brideName groomName')
    .sort({ createdAt: -1 })
    .lean();

  return stringifyCsv(
    ['Guest Code', 'Full Name', 'Phone', 'Email', 'Family Side', 'Wedding', 'Invitation Status', 'RSVP', 'Attended'],
    guests.map((g) => {
      const wed = g.weddingId as unknown as { weddingCode?: string; brideName?: string; groomName?: string } | null;
      return [
        g.guestCode,
        g.fullName,
        g.phone,
        g.email ?? '',
        g.familySide,
        wed ? `${wed.weddingCode} (${wed.brideName} & ${wed.groomName})` : '',
        g.invitationStatus,
        g.rsvpStatus,
        g.attended ? 'Yes' : 'No',
      ];
    })
  );
}
