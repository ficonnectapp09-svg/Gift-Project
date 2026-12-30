import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IInvitationRecipient extends Document {
  recipientCode: string;
  weddingId: Types.ObjectId;
  familyId?: Types.ObjectId;
  familySide: FamilySide;
  referringUserId?: Types.ObjectId;
  invitationId?: Types.ObjectId;
  displayName: string;
  phone?: string;
  email?: string;
  preferredChannel: 'whatsapp' | 'sms' | 'email';
  publicToken: string;
  invitationUrl: string;
  invitationStatus: 'imported' | 'prepared' | 'revoked';
  deliveryStatus:
    | 'not_sent'
    | 'share_initiated'
    | 'awaiting_confirmation'
    | 'owner_confirmed_sent'
    | 'provider_accepted'
    | 'delivered'
    | 'failed';
  rsvpStatus: 'pending' | 'accepted' | 'maybe' | 'declined';
  giftContributed: boolean;
  optedOut: boolean;
  lastChannel?: 'whatsapp' | 'sms' | 'email';
  lastFailureReason?: string;
  dispatchedAt?: Date;
  viewedAt?: Date;
  rsvpRespondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const invitationRecipientSchema = new Schema<IInvitationRecipient>(
  {
    recipientCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    referringUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', index: true },
    displayName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    preferredChannel: { type: String, enum: ['whatsapp', 'sms', 'email'], default: 'whatsapp' },
    publicToken: { type: String, required: true, unique: true, trim: true, index: true },
    invitationUrl: { type: String, required: true, trim: true },
    invitationStatus: { type: String, enum: ['imported', 'prepared', 'revoked'], default: 'imported', index: true },
    deliveryStatus: {
      type: String,
      enum: [
        'not_sent',
        'share_initiated',
        'awaiting_confirmation',
        'owner_confirmed_sent',
        'provider_accepted',
        'delivered',
        'failed',
      ],
      default: 'not_sent',
      index: true,
    },
    rsvpStatus: { type: String, enum: ['pending', 'accepted', 'maybe', 'declined'], default: 'pending', index: true },
    giftContributed: { type: Boolean, default: false },
    optedOut: { type: Boolean, default: false },
    lastChannel: { type: String, enum: ['whatsapp', 'sms', 'email'] },
    lastFailureReason: { type: String, trim: true },
    dispatchedAt: { type: Date },
    viewedAt: { type: Date },
    rsvpRespondedAt: { type: Date },
  },
  { collection: 'invitation_recipients', timestamps: true }
);

invitationRecipientSchema.index(
  { weddingId: 1, familySide: 1, phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string', $gt: '' } } }
);
invitationRecipientSchema.index(
  { weddingId: 1, familySide: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string', $gt: '' } } }
);
invitationRecipientSchema.index({ phone: 1, invitationStatus: 1 });
invitationRecipientSchema.index({ email: 1, invitationStatus: 1 });

export const InvitationRecipient = mongoose.model<IInvitationRecipient>(
  'InvitationRecipient',
  invitationRecipientSchema
);
