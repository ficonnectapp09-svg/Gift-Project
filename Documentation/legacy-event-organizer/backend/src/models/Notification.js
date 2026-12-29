import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    notificationCode: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    channel: { type: String, enum: ['in_app', 'email', 'sms', 'whatsapp'], default: 'in_app', index: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    module: { type: String, trim: true, index: true },
    deliveryStatus: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'failed', 'read'],
      default: 'sent',
      index: true,
    },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
  },
  { collection: 'notifications', timestamps: true }
);

export const Notification = mongoose.model('Notification', notificationSchema);
