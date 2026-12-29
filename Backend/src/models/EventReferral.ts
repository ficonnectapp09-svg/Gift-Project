import mongoose, { Schema, Document, Types } from 'mongoose';
import { EVENT_REFERRAL_STATUSES, FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IEventReferral extends Document {
  referralCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  createdByUserId?: Types.ObjectId;
  referringUserId?: Types.ObjectId;
  referringMemberName?: string;
  referringMemberRole?: string;
  targetUrl: string;
  deepLinkUrl: string;
  channelStats: {
    whatsapp: number;
    sms: number;
    copyLink: number;
    qrScan: number;
  };
  clickCount: number;
  uniqueVisitorCount: number;
  registeredGuestCount: number;
  contributorCount: number;
  conversionCount: number;
  status: (typeof EVENT_REFERRAL_STATUSES)[number];
  createdAt: Date;
  updatedAt: Date;
}

const eventReferralSchema = new Schema<IEventReferral>(
  {
    referralCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    referringUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    referringMemberName: { type: String, trim: true },
    referringMemberRole: { type: String, trim: true },
    targetUrl: { type: String, required: true, trim: true },
    deepLinkUrl: { type: String, required: true, trim: true },
    channelStats: {
      whatsapp: { type: Number, default: 0, min: 0 },
      sms: { type: Number, default: 0, min: 0 },
      copyLink: { type: Number, default: 0, min: 0 },
      qrScan: { type: Number, default: 0, min: 0 },
    },
    clickCount: { type: Number, default: 0, min: 0 },
    uniqueVisitorCount: { type: Number, default: 0, min: 0 },
    registeredGuestCount: { type: Number, default: 0, min: 0 },
    contributorCount: { type: Number, default: 0, min: 0 },
    conversionCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: EVENT_REFERRAL_STATUSES, default: 'active', index: true },
  },
  { collection: 'event_referrals', timestamps: true }
);

eventReferralSchema.index({ weddingId: 1, familySide: 1, createdByUserId: 1 });

export const EventReferral = mongoose.model<IEventReferral>('EventReferral', eventReferralSchema);
