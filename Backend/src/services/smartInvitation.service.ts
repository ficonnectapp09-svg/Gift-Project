import crypto from 'crypto';
import { Types } from 'mongoose';
import { getEnv } from '../config/env.js';
import { FamilySide } from '../constants/enums.js';
import { BrideFamily } from '../models/BrideFamily.js';
import { CollectionQr } from '../models/CollectionQr.js';
import { Contributor } from '../models/Contributor.js';
import { EventReferral } from '../models/EventReferral.js';
import { EventType } from '../models/EventType.js';
import { GroomFamily } from '../models/GroomFamily.js';
import { Guest } from '../models/Guest.js';
import { HostFamily } from '../models/HostFamily.js';
import { Invitation } from '../models/Invitation.js';
import { InvitationDispatch } from '../models/InvitationDispatch.js';
import { InvitationRecipient } from '../models/InvitationRecipient.js';
import { MoiTransaction } from '../models/MoiTransaction.js';
import { Notification } from '../models/Notification.js';
import { IUser, User } from '../models/User.js';
import { Wedding } from '../models/Wedding.js';
import { getOrCreateActiveCollectionQr } from './collectionQr.service.js';
import { dispatchNotificationMessage } from './messaging.service.js';
import { normalizeEmail } from '../validators/common.validator.js';

function randomCode(prefix: string, len = 6): string {
  return `${prefix}-${crypto.randomBytes(len).toString('hex').slice(0, len).toUpperCase()}`;
}

export async function lookupExistingUserExact(params: { phone?: string; giftId?: string }) {
  const phone = params.phone?.replace(/\D/g, '').trim();
  const giftId = params.giftId?.trim().toUpperCase();

  if (!phone && !giftId) {
    return null;
  }

  let user: IUser | null = null;
  if (giftId) {
    user = await User.findOne({ giftId, status: 'active' }).select('_id name giftId');
  } else if (phone && phone.length >= 7) {
    const escaped = phone.slice(-10);
    user = await User.findOne({
      status: 'active',
      phoneVerified: true,
      $or: [{ phone }, { phone: new RegExp(`${escaped}$`) }],
    }).select('_id name giftId');
  }

  if (!user) return null;
  return {
    _id: String(user._id),
    name: user.name,
    giftId: user.giftId || `GP-${String(user._id).slice(-8).toUpperCase()}`,
  };
}

export async function createSmartInvitation(input: {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  createdBy: Types.ObjectId | string;
  title: string;
  eventMessage?: string;
  channelType?: 'digital' | 'whatsapp' | 'sms' | 'email';
  templateName?: string;
  accessMode?: 'general' | 'personalized';
  targetUserId?: string;
  targetName?: string;
}) {
  const accessMode = input.accessMode || (input.targetUserId || input.targetName ? 'personalized' : 'general');

  if (accessMode === 'personalized' && input.targetUserId) {
    const existing = await Invitation.findOne({
      weddingId: input.weddingId,
      familySide: input.familySide,
      targetUserId: new Types.ObjectId(input.targetUserId),
      status: 'active',
    });
    if (existing) {
      return { invitation: existing, reused: true };
    }
  }

  const qr = await CollectionQr.findOne({
    weddingId: input.weddingId,
    familySide: input.familySide,
    status: 'active',
  });

  const opaqueToken = accessMode === 'personalized' ? crypto.randomBytes(12).toString('hex') : undefined;
  const shareSlug = qr?.publicSlug || randomCode('INV', 5).toLowerCase();
  const uniqueShareSlug = accessMode === 'personalized' ? `${shareSlug}-${crypto.randomBytes(3).toString('hex')}` : `${shareSlug}-${crypto.randomBytes(2).toString('hex')}`;

  const invitation = await Invitation.create({
    invitationCode: randomCode('INV'),
    weddingId: input.weddingId,
    familySide: input.familySide,
    title: input.title.trim(),
    channelType: input.channelType || 'digital',
    templateName: input.templateName || 'royal_burgundy',
    shareSlug: uniqueShareSlug,
    eventMessage: input.eventMessage?.trim(),
    designStatus: 'approved',
    accessMode,
    status: 'active',
    opaqueToken,
    targetUserId: input.targetUserId ? new Types.ObjectId(input.targetUserId) : undefined,
    targetName: input.targetName?.trim(),
    createdBy: input.createdBy,
  });

  if (input.targetUserId) {
    const targetUser = await User.findById(input.targetUserId).select('_id name email phone');
    if (targetUser) {
      const existingNotif = await Notification.findOne({
        recipientUserId: targetUser._id,
        module: 'invitation',
        relatedRecordId: String(input.weddingId),
      });
      if (!existingNotif) {
        await Notification.create({
          notificationCode: randomCode('NTF'),
          recipientUserId: targetUser._id,
          recipientEmail: targetUser.email,
          recipientPhone: targetUser.phone,
          channel: 'in_app',
          templateKey: 'smart_invitation_received',
          title: `You are invited: ${input.title}`,
          message: input.eventMessage?.trim() || 'Open Gift Project to view your personalized invitation and event details.',
          module: 'invitation',
          relatedRecordId: String(input.weddingId),
          deliveryStatus: 'sent',
          sentBy: input.createdBy,
        });
      }
    }
  }

  return { invitation, reused: false };
}

export async function generateOrGetMemberReferral(params: {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  familyId?: Types.ObjectId | string;
  userId: Types.ObjectId | string;
  memberName?: string;
  memberRole?: string;
}) {
  const existing = await EventReferral.findOne({
    weddingId: params.weddingId,
    familySide: params.familySide,
    createdByUserId: params.userId,
    status: 'active',
  });
  if (existing) return existing;

  let qr: { publicSlug?: string } | null =
    (await CollectionQr.findOne({
      weddingId: params.weddingId,
      familySide: params.familySide,
      status: 'active',
    }).lean()) ||
    (await CollectionQr.findOne({ weddingId: params.weddingId, status: 'active' }).lean());

  if (!qr && params.familyId) {
    qr = await getOrCreateActiveCollectionQr({
      weddingId: String(params.weddingId),
      familyId: String(params.familyId),
      familySide: params.familySide,
    });
  }

  const ownerUser = !params.memberName ? await User.findById(params.userId).select('name').lean() : null;
  const resolvedMemberName = params.memberName || ownerUser?.name || 'Family Representative';

  const code = randomCode('REF', 4);
  const slug = qr?.publicSlug || code;
  const webBase = getEnv().PUBLIC_WEB_URL.replace(/\/+$/, '');
  const targetUrl = `${webBase}/greet/${slug}?ref=${code}`;
  const deepLinkUrl = `marriagemoi://invite/${slug}?ref=${code}`;

  return EventReferral.create({
    referralCode: code,
    weddingId: params.weddingId,
    familySide: params.familySide,
    familyId: params.familyId,
    createdByUserId: params.userId,
    referringUserId: params.userId,
    referringMemberName: resolvedMemberName,
    referringMemberRole: params.memberRole || 'family_member',
    targetUrl,
    deepLinkUrl,
    status: 'active',
  });
}

export async function mapUserFromInvitationOrReferral(params: {
  user: IUser;
  invitationToken?: string;
  referralCode?: string;
  slug?: string;
}) {
  const { user, invitationToken, referralCode, slug } = params;
  if (!invitationToken && !referralCode && !slug) return null;

  let weddingId: Types.ObjectId | null = null;
  let familySide: FamilySide = 'host';
  let familyId: Types.ObjectId | undefined;
  let invitationId: Types.ObjectId | undefined;
  let referringUserId: Types.ObjectId | undefined;
  let resolvedRefCode: string | undefined;
  let source: 'invitation' | 'referral' = 'invitation';

  if (invitationToken) {
    const inv = await Invitation.findOne({
      $or: [{ opaqueToken: invitationToken }, { shareSlug: invitationToken }],
      status: { $ne: 'revoked' },
    });
    if (inv) {
      weddingId = inv.weddingId;
      familySide = inv.familySide === 'both' ? 'bride' : inv.familySide;
      invitationId = inv._id;
      referringUserId = inv.createdBy;
      source = 'invitation';
    }
  }

  if (referralCode) {
    const ref = await EventReferral.findOne({ referralCode: referralCode.trim().toUpperCase(), status: 'active' });
    if (ref) {
      weddingId = ref.weddingId;
      familySide = ref.familySide;
      familyId = ref.familyId;
      referringUserId = ref.referringUserId || ref.createdByUserId;
      resolvedRefCode = ref.referralCode;
      source = 'referral';
    }
  }

  if (!weddingId && slug) {
    const qr = await CollectionQr.findOne({
      $or: [{ publicSlug: slug }, { qrTokenId: slug }],
      status: 'active',
    });
    if (qr) {
      weddingId = qr.weddingId;
      familySide = qr.familySide;
      familyId = qr.familyId;
    }
  }

  if (!weddingId) return null;

  const wedding = await Wedding.findById(weddingId).select('brideFamilyId groomFamilyId hostFamilyId');
  if (wedding && !familyId) {
    familyId =
      familySide === 'bride'
        ? wedding.brideFamilyId
        : familySide === 'groom'
        ? wedding.groomFamilyId
        : wedding.hostFamilyId;
  }

  const existingGuest = await Guest.findOne({
    weddingId,
    familySide,
    userId: user._id,
  });

  if (existingGuest) {
    return { guest: existingGuest, created: false };
  }

  const guest = await Guest.create({
    guestCode: randomCode('GST'),
    weddingId,
    familySide,
    familyId,
    userId: user._id,
    source,
    invitationId,
    referralCode: resolvedRefCode,
    referringUserId,
    fullName: user.name,
    phone: user.phone,
    email: user.email,
    invitationStatus: 'sent',
    rsvpStatus: 'pending',
  });

  if (resolvedRefCode) {
    await EventReferral.updateOne(
      { referralCode: resolvedRefCode },
      { $inc: { registeredGuestCount: 1, conversionCount: 1 } }
    );
  }

  return { guest, created: true };
}

export async function getFamilyInvitationAnalytics(weddingId: Types.ObjectId | string, familySide: FamilySide) {
  const wid = new Types.ObjectId(String(weddingId));
  const [invitations, referrals, dispatches, guests, recipients, contributors, moiStats] = await Promise.all([
    Invitation.find({ weddingId: wid, familySide: { $in: [familySide, 'both'] } }).sort({ createdAt: -1 }),
    EventReferral.find({ weddingId: wid, familySide }).sort({ createdAt: -1 }),
    InvitationDispatch.find({ weddingId: wid, familySide }),
    Guest.find({ weddingId: wid, familySide, isArchived: false }),
    InvitationRecipient.find({ weddingId: wid, familySide }),
    Contributor.countDocuments({ weddingId: wid, familySide }),
    MoiTransaction.aggregate([
      { $match: { weddingId: wid, familySide, transactionStatus: 'completed' } },
      { $group: { _id: null, totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
  ]);

  const personalizedCreated = invitations.filter((i) => i.accessMode === 'personalized').length;
  const totalViews =
    invitations.reduce((s, i) => s + (i.viewCount || 0), 0) +
    referrals.reduce((s, r) => s + (r.clickCount || 0), 0) +
    recipients.filter((r) => Boolean(r.viewedAt)).length;
  const savedCount = await User.countDocuments({ savedEventSlugs: { $in: invitations.map((i) => i.shareSlug) } });

  const acceptedFromGuests = guests.filter((g) => g.rsvpStatus === 'accepted').length;
  const maybeFromGuests = guests.filter((g) => g.rsvpStatus === 'maybe').length;
  const declinedFromGuests = guests.filter((g) => g.rsvpStatus === 'declined').length;

  return {
    summary: {
      importedContacts: recipients.length,
      preparedCount: recipients.filter((r) => r.invitationStatus === 'prepared').length,
      totalInvitations: invitations.length,
      personalizedCreated,
      dispatchesSent: dispatches.length,
      deliveredCount: recipients.filter((r) => r.deliveryStatus === 'delivered' || r.deliveryStatus === 'provider_accepted').length,
      totalViews,
      uniqueViews: recipients.filter((r) => Boolean(r.viewedAt)).length,
      savedInvitations: savedCount,
      acceptedInvitations: acceptedFromGuests + recipients.filter((r) => r.rsvpStatus === 'accepted').length,
      maybeInvitations: maybeFromGuests + recipients.filter((r) => r.rsvpStatus === 'maybe').length,
      declinedInvitations: declinedFromGuests + recipients.filter((r) => r.rsvpStatus === 'declined').length,
      pendingResponses: recipients.filter((r) => r.rsvpStatus === 'pending').length,
      registeredGuests: guests.filter((g) => g.userId).length,
      verifiedContributors: contributors,
      confirmedContributionAmount: moiStats[0]?.totalAmount || 0,
      confirmedContributionCount: moiStats[0]?.count || 0,
    },
    invitations,
    referrals,
  };
}

function slugifyFamilySegment(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'family'
  );
}

function normalizeRecipientPhone(raw?: string): string | undefined {
  if (!raw) return undefined;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return undefined;
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

export async function importFamilyRecipients(input: {
  weddingId: Types.ObjectId | string;
  familyId?: Types.ObjectId | string;
  familySide: FamilySide;
  referringUserId: Types.ObjectId | string;
  familyDisplayName?: string;
  contacts: Array<{
    displayName: string;
    phone?: string;
    email?: string;
    preferredChannel?: 'whatsapp' | 'sms' | 'email';
  }>;
}) {
  const wid = new Types.ObjectId(String(input.weddingId));
  const env = getEnv();
  const baseUrl = (env.PUBLIC_WEB_URL || 'http://localhost:5176').replace(/\/$/, '');
  const familySlug = slugifyFamilySegment(input.familyDisplayName || `${input.familySide}-family`);

  let defaultInv = await Invitation.findOne({ weddingId: wid, familySide: input.familySide, status: 'active' });
  if (!defaultInv) {
    const created = await createSmartInvitation({
      weddingId: wid,
      familySide: input.familySide,
      createdBy: input.referringUserId,
      title: `${input.familyDisplayName || 'Family'} Digital Invitation`,
      accessMode: 'general',
    });
    defaultInv = created.invitation;
  }

  let imported = 0;
  let duplicatesSkipped = 0;
  const records = [];

  for (const raw of input.contacts || []) {
    const displayName = String(raw.displayName || '').trim();
    const phone = normalizeRecipientPhone(raw.phone);
    const email = raw.email ? normalizeEmail(String(raw.email)) : undefined;
    if (!displayName || (!phone && !email)) continue;

    const dupOr: Array<Record<string, unknown>> = [];
    if (phone) dupOr.push({ phone });
    if (email) dupOr.push({ email });
    const existing = await InvitationRecipient.findOne({
      weddingId: wid,
      familySide: input.familySide,
      $or: dupOr,
    });
    if (existing) {
      duplicatesSkipped += 1;
      records.push(existing);
      continue;
    }

    const publicToken = crypto.randomBytes(12).toString('hex');
    const invitationUrl = `${baseUrl}/invite/${familySlug}/${publicToken}`;
    const doc = await InvitationRecipient.create({
      recipientCode: randomCode('RCP'),
      weddingId: wid,
      familyId: input.familyId ? new Types.ObjectId(String(input.familyId)) : undefined,
      familySide: input.familySide,
      referringUserId: new Types.ObjectId(String(input.referringUserId)),
      invitationId: defaultInv._id,
      displayName,
      phone,
      email,
      preferredChannel: raw.preferredChannel || (phone ? 'whatsapp' : 'email'),
      publicToken,
      invitationUrl,
      invitationStatus: 'imported',
      deliveryStatus: 'not_sent',
      rsvpStatus: 'pending',
    });
    imported += 1;
    records.push(doc);
  }

  return { imported, duplicatesSkipped, records };
}

export async function listFamilyRecipients(params: {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  search?: string;
  status?: string;
}) {
  const filter: Record<string, unknown> = {
    weddingId: new Types.ObjectId(String(params.weddingId)),
    familySide: params.familySide,
  };
  if (params.status && params.status !== 'all') {
    filter.$or = [{ deliveryStatus: params.status }, { rsvpStatus: params.status }, { invitationStatus: params.status }];
  }
  if (params.search?.trim()) {
    const q = new RegExp(params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [{ $or: [{ displayName: q }, { phone: q }, { email: q }] }];
  }
  return InvitationRecipient.find(filter).sort({ displayName: 1 }).lean();
}

export async function updateFamilyRecipient(params: {
  id: string;
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  displayName?: string;
  phone?: string;
  email?: string;
  preferredChannel?: 'whatsapp' | 'sms' | 'email';
  optedOut?: boolean;
}) {
  const setFields: Record<string, unknown> = {};
  if (params.displayName?.trim()) setFields.displayName = params.displayName.trim();
  if (params.phone !== undefined) setFields.phone = normalizeRecipientPhone(params.phone) || '';
  if (params.email !== undefined) setFields.email = params.email ? normalizeEmail(params.email) : '';
  if (params.preferredChannel) setFields.preferredChannel = params.preferredChannel;
  if (typeof params.optedOut === 'boolean') setFields.optedOut = params.optedOut;

  return InvitationRecipient.findOneAndUpdate(
    { _id: params.id, weddingId: new Types.ObjectId(String(params.weddingId)), familySide: params.familySide },
    { $set: setFields },
    { new: true }
  ).lean();
}

export async function removeFamilyRecipient(params: {
  id: string;
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
}) {
  return InvitationRecipient.findOneAndDelete({
    _id: params.id,
    weddingId: new Types.ObjectId(String(params.weddingId)),
    familySide: params.familySide,
  }).lean();
}

export async function updateRecipientShareStatus(input: {
  id: string;
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  deliveryStatus: 'share_initiated' | 'awaiting_confirmation' | 'owner_confirmed_sent' | 'failed';
  channel?: 'whatsapp' | 'sms' | 'email';
  failureReason?: string;
}) {
  const updated = await InvitationRecipient.findOneAndUpdate(
    {
      _id: new Types.ObjectId(input.id),
      weddingId: new Types.ObjectId(String(input.weddingId)),
      familySide: input.familySide,
    },
    {
      $set: {
        invitationStatus: 'prepared',
        deliveryStatus: input.deliveryStatus,
        ...(input.channel ? { lastChannel: input.channel } : {}),
        ...(input.failureReason ? { lastFailureReason: input.failureReason } : { $unset: {} }),
        dispatchedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (updated && updated.invitationId && input.deliveryStatus === 'owner_confirmed_sent') {
    await InvitationDispatch.create({
      dispatchCode: randomCode('DSP'),
      invitationId: updated.invitationId,
      weddingId: new Types.ObjectId(String(input.weddingId)),
      familySide: input.familySide,
      recipientName: updated.displayName,
      recipientPhone: updated.phone,
      recipientEmail: updated.email,
      dispatchType: 'digital_share',
      channel: input.channel || updated.lastChannel || 'whatsapp',
      deliveryStatus: 'dispatched',
      dispatchedAt: new Date(),
    }).catch(() => {});
  }

  return updated;
}

export async function bulkDispatchFamilyRecipients(input: {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  recipientIds: string[];
  channel: 'whatsapp' | 'sms' | 'email';
  mode?: 'composer' | 'provider';
  customMessage?: string;
  resendFailedOnly?: boolean;
}) {
  const wid = new Types.ObjectId(String(input.weddingId));
  const wedding = await Wedding.findById(wid).lean();
  const eventType = wedding?.eventTypeCode
    ? await EventType.findOne({ code: wedding.eventTypeCode }).select('name').lean()
    : null;

  let invitingFamilyName =
    input.familySide === 'bride'
      ? 'Bride Family'
      : input.familySide === 'groom'
        ? 'Groom Family'
        : 'Host Family';
  if (input.familySide === 'bride' && wedding?.brideFamilyId) {
    const bf = await BrideFamily.findById(wedding.brideFamilyId).select('familyHeadName').lean();
    if (bf?.familyHeadName) invitingFamilyName = `${bf.familyHeadName} (Bride Family)`;
  } else if (input.familySide === 'groom' && wedding?.groomFamilyId) {
    const gf = await GroomFamily.findById(wedding.groomFamilyId).select('familyHeadName').lean();
    if (gf?.familyHeadName) invitingFamilyName = `${gf.familyHeadName} (Groom Family)`;
  } else if (input.familySide === 'host' && wedding?.hostFamilyId) {
    const hf = await HostFamily.findById(wedding.hostFamilyId).select('familyHeadName').lean();
    if (hf?.familyHeadName) invitingFamilyName = `${hf.familyHeadName} (Host Family)`;
  }

  const eventTitle =
    wedding?.brideName && wedding?.groomName
      ? `${wedding.brideName} & ${wedding.groomName}`
      : wedding?.honoreeName || wedding?.eventName || 'Celebration Event';
  const eventTypeLabel = eventType?.name || wedding?.eventName || 'Celebration';
  const eventDateStr = wedding?.weddingDate
    ? new Date(wedding.weddingDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : 'TBA';
  const eventTimeStr = wedding?.weddingTime || 'TBA';
  const eventVenueStr = [wedding?.venue, wedding?.district, wedding?.state].filter(Boolean).join(', ') || 'TBA';

  const recipients = await InvitationRecipient.find({
    _id: { $in: input.recipientIds.map((id) => new Types.ObjectId(id)) },
    weddingId: wid,
    familySide: input.familySide,
    optedOut: { $ne: true },
  });

  const results: Array<{
    recipientId: string;
    displayName: string;
    phone?: string;
    whatsappDigits?: string;
    email?: string;
    subject?: string;
    status: string;
    reason?: string;
    shareUrl?: string;
    message?: string;
  }> = [];

  for (const r of recipients) {
    if (input.resendFailedOnly && r.deliveryStatus !== 'failed') {
      continue;
    }
    if (r.deliveryStatus === 'delivered' || r.deliveryStatus === 'provider_accepted' || r.deliveryStatus === 'owner_confirmed_sent') {
      results.push({ recipientId: String(r._id), displayName: r.displayName, status: 'skipped_already_sent' });
      continue;
    }
    if ((input.channel === 'sms' || input.channel === 'whatsapp') && !r.phone) {
      await InvitationRecipient.updateOne({ _id: r._id }, { $set: { deliveryStatus: 'failed', lastFailureReason: 'Missing mobile number' } });
      results.push({ recipientId: String(r._id), displayName: r.displayName, status: 'failed', reason: 'Missing mobile number' });
      continue;
    }
    if (input.channel === 'email' && !r.email) {
      await InvitationRecipient.updateOne({ _id: r._id }, { $set: { deliveryStatus: 'failed', lastFailureReason: 'Missing email address' } });
      results.push({ recipientId: String(r._id), displayName: r.displayName, status: 'failed', reason: 'Missing email address' });
      continue;
    }

    const defaultMsg = [
      `Dear ${r.displayName},`,
      '',
      `With great joy, our ${invitingFamilyName} warmly invites you to attend ${eventTitle}.`,
      '',
      `Event: ${eventTypeLabel}`,
      `Date: ${eventDateStr}`,
      `Time: ${eventTimeStr}`,
      `Venue: ${eventVenueStr}`,
      '',
      'We look forward to your presence and blessings.',
      '',
      'View your invitation here:',
      r.invitationUrl,
      '',
      'You can view the invitation, confirm your attendance, send wishes and contribute gifts through Gift Project.',
      '',
      'Warm regards,',
      invitingFamilyName,
    ].join('\n');

    const personalizedMsg = (input.customMessage || defaultMsg)
      .replace(/\{\{name\}\}/gi, r.displayName)
      .replace(/\{\{link\}\}/gi, r.invitationUrl);

    const whatsappDigits = r.phone ? r.phone.replace(/\D/g, '') : undefined;
    const emailSubject = `You are invited to ${eventTitle} — ${invitingFamilyName}`;

    if (input.channel === 'whatsapp' || input.mode === 'composer') {
      await InvitationRecipient.updateOne(
        { _id: r._id },
        {
          $set: {
            invitationStatus: 'prepared',
            deliveryStatus: 'awaiting_confirmation',
            lastChannel: input.channel,
            lastFailureReason: undefined,
            dispatchedAt: new Date(),
          },
        }
      );
      results.push({
        recipientId: String(r._id),
        displayName: r.displayName,
        phone: r.phone,
        whatsappDigits,
        email: r.email,
        subject: emailSubject,
        status: 'awaiting_confirmation',
        shareUrl: r.invitationUrl,
        message: personalizedMsg,
      });
      continue;
    }

    const dispatchRes = await dispatchNotificationMessage({
      channel: input.channel,
      recipientEmail: r.email,
      recipientPhone: r.phone,
      title: emailSubject,
      message: personalizedMsg,
    });

    const newStatus = dispatchRes.deliveryStatus === 'sent' ? 'provider_accepted' : 'failed';
    await InvitationRecipient.updateOne(
      { _id: r._id },
      {
        $set: {
          invitationStatus: 'prepared',
          deliveryStatus: newStatus,
          lastChannel: input.channel,
          lastFailureReason: dispatchRes.failureReason || undefined,
          dispatchedAt: new Date(),
        },
      }
    );

    if (r.invitationId) {
      await InvitationDispatch.create({
        dispatchCode: randomCode('DSP'),
        invitationId: r.invitationId,
        weddingId: wid,
        familySide: input.familySide,
        recipientName: r.displayName,
        recipientPhone: r.phone,
        recipientEmail: r.email,
        dispatchType: 'digital_share',
        channel: input.channel,
        deliveryStatus: dispatchRes.deliveryStatus === 'sent' ? 'dispatched' : 'failed',
        failureReason: dispatchRes.failureReason,
        dispatchedAt: new Date(),
      });
    }

    results.push({
      recipientId: String(r._id),
      displayName: r.displayName,
      phone: r.phone,
      email: r.email,
      subject: emailSubject,
      shareUrl: r.invitationUrl,
      message: personalizedMsg,
      status: newStatus,
      reason: dispatchRes.failureReason,
    });
  }

  return {
    totalProcessed: results.length,
    acceptedCount: results.filter((r) => r.status === 'provider_accepted' || r.status === 'awaiting_confirmation' || r.status === 'share_initiated').length,
    failedCount: results.filter((r) => r.status === 'failed').length,
    results,
  };
}
