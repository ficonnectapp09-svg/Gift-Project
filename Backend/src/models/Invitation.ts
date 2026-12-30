import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  FAMILY_SIDES,
  FamilySide,
  INVITATION_CHANNELS,
  INVITATION_DESIGN_STATUSES,
  REMINDER_DAYS_OPTIONS,
} from '../constants/enums.js';

export interface IInvitation extends Document {
  invitationCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide | 'both';
  title: string;
  channelType: (typeof INVITATION_CHANNELS)[number];
  templateName: string;
  templateCategory?: string;
  designPreviewUrl?: string;
  shareSlug: string;
  eventMessage?: string;
  designStatus: (typeof INVITATION_DESIGN_STATUSES)[number];
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  designRemarks?: string;
  accessMode: 'general' | 'personalized';
  status: 'active' | 'revoked' | 'expired';
  opaqueToken?: string;
  targetUserId?: Types.ObjectId;
  targetName?: string;
  viewCount: number;
  uniqueViewers: number;
  rsvpAcceptedCount: number;
  rsvpDeclinedCount: number;
  revokedAt?: Date;
  reminderSchedule: {
    enabled: boolean;
    daysBefore: number[];
    channels: ('email' | 'sms' | 'whatsapp')[];
    dispatchedOffsets: number[];
  };
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const invitationSchema = new Schema<IInvitation>(
  {
    invitationCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, 'both'], default: 'both', index: true },
    title: { type: String, required: true, trim: true },
    channelType: { type: String, enum: INVITATION_CHANNELS, required: true, index: true },
    templateName: { type: String, required: true, trim: true },
    templateCategory: { type: String, trim: true },
    designPreviewUrl: { type: String, trim: true },
    shareSlug: { type: String, required: true, unique: true, trim: true },
    eventMessage: { type: String, trim: true },
    designStatus: { type: String, enum: INVITATION_DESIGN_STATUSES, default: 'draft', index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    designRemarks: { type: String, trim: true },
    accessMode: { type: String, enum: ['general', 'personalized'], default: 'general', index: true },
    status: { type: String, enum: ['active', 'revoked', 'expired'], default: 'active', index: true },
    opaqueToken: { type: String, unique: true, sparse: true, trim: true, index: true },
    targetUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    targetName: { type: String, trim: true },
    viewCount: { type: Number, default: 0, min: 0 },
    uniqueViewers: { type: Number, default: 0, min: 0 },
    rsvpAcceptedCount: { type: Number, default: 0, min: 0 },
    rsvpDeclinedCount: { type: Number, default: 0, min: 0 },
    revokedAt: { type: Date },
    reminderSchedule: {
      enabled: { type: Boolean, default: true },
      daysBefore: {
        type: [Number],
        default: [...REMINDER_DAYS_OPTIONS],
        validate: {
          validator: (arr: number[]) => arr.every((d) => [7, 4, 1, 0].includes(d)),
          message: 'Reminder days must be from [7, 4, 1, 0]',
        },
      },
      channels: { type: [String], enum: ['email', 'sms', 'whatsapp'], default: ['email', 'whatsapp'] },
      dispatchedOffsets: { type: [Number], default: [] },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'invitations', timestamps: true }
);

invitationSchema.index({ weddingId: 1, familySide: 1, status: 1, createdAt: -1 });
invitationSchema.index({ targetUserId: 1, status: 1 });

export const Invitation = mongoose.model<IInvitation>('Invitation', invitationSchema);
