import mongoose, { Schema, Document, Types } from 'mongoose';
import { NOTIFICATION_CHANNELS } from '../constants/enums.js';

export interface INotification extends Document {
  notificationCode: string;
  recipientUserId?: Types.ObjectId;
  recipientEmail?: string;
  recipientPhone?: string;
  channel: (typeof NOTIFICATION_CHANNELS)[number];
  templateKey?: string;
  title: string;
  message: string;
  module?: string;
  relatedRecordId?: Types.ObjectId;
  deliveryStatus: 'queued' | 'sent' | 'delivered' | 'failed' | 'read';
  providerResponseId?: string;
  failureReason?: string;
  isRead: boolean;
  readAt?: Date;
  sentBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    notificationCode: { type: String, required: true, unique: true, trim: true, index: true },
    recipientUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    recipientEmail: { type: String, lowercase: true, trim: true },
    recipientPhone: { type: String, trim: true },
    channel: { type: String, enum: NOTIFICATION_CHANNELS, default: 'in_app', index: true },
    templateKey: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    module: { type: String, trim: true, index: true },
    relatedRecordId: { type: Schema.Types.ObjectId },
    deliveryStatus: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'failed', 'read'],
      default: 'sent',
      index: true,
    },
    providerResponseId: { type: String, trim: true },
    failureReason: { type: String, trim: true },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
    sentBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'notifications', timestamps: true }
);

notificationSchema.index({ recipientUserId: 1, isRead: 1 });
notificationSchema.index({ recipientUserId: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
