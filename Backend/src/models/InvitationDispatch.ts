import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IInvitationDispatch extends Document {
  dispatchCode: string;
  invitationId: Types.ObjectId;
  orderId?: Types.ObjectId;
  weddingId: Types.ObjectId;
  guestId?: Types.ObjectId;
  familySide: FamilySide;
  recipientName: string;
  recipientPhone?: string;
  recipientEmail?: string;
  recipientAddress?: string;
  dispatchType: 'digital_share' | 'physical_courier' | 'reminder_7d' | 'reminder_4d' | 'reminder_1d' | 'reminder_0d';
  channel: 'email' | 'sms' | 'whatsapp' | 'courier' | 'share_link';
  courierName?: string;
  awbTrackingNumber?: string;
  deliveryStatus: 'pending' | 'dispatched' | 'in_transit' | 'delivered' | 'failed' | 'rsvp_confirmed';
  providerMessageId?: string;
  failureReason?: string;
  dispatchedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const invitationDispatchSchema = new Schema<IInvitationDispatch>(
  {
    dispatchCode: { type: String, required: true, unique: true, trim: true, index: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'InvitationOrder' },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    guestId: { type: Schema.Types.ObjectId, ref: 'Guest', index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    recipientName: { type: String, required: true, trim: true },
    recipientPhone: { type: String, trim: true },
    recipientEmail: { type: String, lowercase: true, trim: true },
    recipientAddress: { type: String, trim: true },
    dispatchType: {
      type: String,
      enum: ['digital_share', 'physical_courier', 'reminder_7d', 'reminder_4d', 'reminder_1d', 'reminder_0d'],
      required: true,
      index: true,
    },
    channel: { type: String, enum: ['email', 'sms', 'whatsapp', 'courier', 'share_link'], required: true },
    courierName: { type: String, trim: true },
    awbTrackingNumber: { type: String, trim: true },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'dispatched', 'in_transit', 'delivered', 'failed', 'rsvp_confirmed'],
      default: 'pending',
      index: true,
    },
    providerMessageId: { type: String, trim: true },
    failureReason: { type: String, trim: true },
    dispatchedAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { collection: 'invitation_dispatches', timestamps: true }
);

export const InvitationDispatch = mongoose.model<IInvitationDispatch>(
  'InvitationDispatch',
  invitationDispatchSchema
);
