import mongoose, { Schema, Document, Types } from 'mongoose';
import { SUPPORT_PRIORITIES, SUPPORT_STATUSES } from '../constants/enums.js';

export interface ISupportTicket extends Document {
  ticketNumber: string;
  subject: string;
  description: string;
  category: 'wedding' | 'moi_transaction' | 'settlement' | 'refund' | 'moi_card' | 'gift' | 'travel' | 'invitation' | 'technical' | 'other';
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requesterType: 'bride_family' | 'groom_family' | 'organizer' | 'collection_executive' | 'guest' | 'vendor' | 'internal';
  weddingId?: Types.ObjectId;
  priority: (typeof SUPPORT_PRIORITIES)[number];
  status: (typeof SUPPORT_STATUSES)[number];
  assignedTo?: Types.ObjectId;
  escalatedTo?: Types.ObjectId;
  escalationReason?: string;
  escalatedAt?: Date;
  internalNotes: {
    note: string;
    authorId: Types.ObjectId;
    authorName: string;
    createdAt: Date;
  }[];
  resolutionSummary?: string;
  resolvedBy?: Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: { type: String, required: true, unique: true, trim: true, index: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['wedding', 'moi_transaction', 'settlement', 'refund', 'moi_card', 'gift', 'travel', 'invitation', 'technical', 'other'],
      default: 'other',
      index: true,
    },
    requesterName: { type: String, required: true, trim: true },
    requesterEmail: { type: String, required: true, lowercase: true, trim: true },
    requesterPhone: { type: String, trim: true },
    requesterType: {
      type: String,
      enum: ['bride_family', 'groom_family', 'organizer', 'collection_executive', 'guest', 'vendor', 'internal'],
      default: 'internal',
    },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    priority: { type: String, enum: SUPPORT_PRIORITIES, default: 'medium', index: true },
    status: { type: String, enum: SUPPORT_STATUSES, default: 'open', index: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    escalatedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    escalationReason: { type: String, trim: true },
    escalatedAt: { type: Date },
    internalNotes: [
      {
        note: { type: String, required: true },
        authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        authorName: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    resolutionSummary: { type: String, trim: true },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { collection: 'support_tickets', timestamps: true }
);

export const SupportTicket = mongoose.model<ISupportTicket>('SupportTicket', supportTicketSchema);
