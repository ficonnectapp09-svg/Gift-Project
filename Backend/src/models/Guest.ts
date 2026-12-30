import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  FAMILY_SIDES,
  FamilySide,
  GUEST_INVITATION_STATUSES,
  GUEST_RSVP_STATUSES,
} from '../constants/enums.js';

export interface IGuest extends Document {
  guestCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  userId?: Types.ObjectId;
  source: 'manual' | 'invitation' | 'referral' | 'bulk_import';
  invitationId?: Types.ObjectId;
  referralCode?: string;
  referringUserId?: Types.ObjectId;
  fullName: string;
  phone?: string;
  email?: string;
  relationship?: string;
  city?: string;
  address?: string;
  pincode?: string;
  guestCategory: 'vip' | 'family' | 'friend' | 'colleague' | 'other';
  invitedCount: number;
  invitationStatus: (typeof GUEST_INVITATION_STATUSES)[number];
  rsvpStatus: (typeof GUEST_RSVP_STATUSES)[number];
  rsvpRespondedAt?: Date;
  attended: boolean;
  attendedAt?: Date;
  notes?: string;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const guestSchema = new Schema<IGuest>(
  {
    guestCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    source: { type: String, enum: ['manual', 'invitation', 'referral', 'bulk_import'], default: 'manual', index: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', index: true },
    referralCode: { type: String, uppercase: true, trim: true, index: true },
    referringUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true },
    relationship: { type: String, trim: true },
    city: { type: String, trim: true },
    address: { type: String, trim: true },
    pincode: { type: String, trim: true },
    guestCategory: {
      type: String,
      enum: ['vip', 'family', 'friend', 'colleague', 'other'],
      default: 'family',
    },
    invitedCount: { type: Number, default: 1, min: 1 },
    invitationStatus: { type: String, enum: GUEST_INVITATION_STATUSES, default: 'not_sent', index: true },
    rsvpStatus: { type: String, enum: GUEST_RSVP_STATUSES, default: 'pending', index: true },
    rsvpRespondedAt: { type: Date },
    attended: { type: Boolean, default: false, index: true },
    attendedAt: { type: Date },
    notes: { type: String, trim: true },
    isArchived: { type: Boolean, default: false, index: true },
  },
  { collection: 'guests', timestamps: true }
);

guestSchema.index({ weddingId: 1, familySide: 1, rsvpStatus: 1 });
guestSchema.index({ weddingId: 1, familySide: 1, isArchived: 1, createdAt: -1 });
guestSchema.index({ userId: 1, isArchived: 1 });
guestSchema.index({ phone: 1, isArchived: 1 });
guestSchema.index({ email: 1, isArchived: 1 });
guestSchema.index(
  { weddingId: 1, familySide: 1, userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $exists: true } } }
);

export const Guest = mongoose.model<IGuest>('Guest', guestSchema);
