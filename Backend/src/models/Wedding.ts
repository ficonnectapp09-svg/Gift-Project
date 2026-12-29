import mongoose, { Schema, Document, Types } from 'mongoose';
import { EVENT_STRUCTURES, EventStructure, WEDDING_STATUSES } from '../constants/enums.js';

export interface IWedding extends Document {
  weddingCode: string;
  eventTypeId?: Types.ObjectId;
  eventTypeCode: string;
  eventName: string;
  eventStructure: EventStructure;
  brideName?: string;
  groomName?: string;
  honoreeName?: string;
  dynamicProfile?: Record<string, string>;
  greetingConfig?: {
    headline?: string;
    message?: string;
  };
  eventPhotos?: string[];
  weddingDate: Date;
  weddingTime: string;
  venue: string;
  address: string;
  state: string;
  district: string;
  pincode: string;
  organizerId?: Types.ObjectId;
  referralCodeUsed?: string;
  brideFamilyId?: Types.ObjectId;
  groomFamilyId?: Types.ObjectId;
  hostFamilyId?: Types.ObjectId;
  status: (typeof WEDDING_STATUSES)[number];
  collectionStatus: 'open' | 'closed';
  reconciliationStatus: 'pending' | 'reconciled';
  settlementStatus: 'pending' | 'partial' | 'settled';
  fulfillmentStatus: 'pending' | 'completed';
  completedAt?: Date;
  approvalRemarks?: string;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  reminderConfig: {
    daysBefore: number[];
    channels: ('email' | 'sms' | 'whatsapp')[];
  };
  createdBy?: Types.ObjectId;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const weddingSchema = new Schema<IWedding>(
  {
    weddingCode: { type: String, required: true, unique: true, trim: true, index: true },
    eventTypeId: { type: Schema.Types.ObjectId, ref: 'EventType', index: true },
    eventTypeCode: { type: String, default: 'wedding', lowercase: true, trim: true, index: true },
    eventName: { type: String, default: 'Wedding', trim: true },
    eventStructure: { type: String, enum: EVENT_STRUCTURES, default: 'dual', index: true },
    brideName: { type: String, trim: true, default: '' },
    groomName: { type: String, trim: true, default: '' },
    honoreeName: { type: String, trim: true },
    dynamicProfile: { type: Schema.Types.Mixed, default: {} },
    greetingConfig: {
      headline: { type: String, trim: true },
      message: { type: String, trim: true },
    },
    eventPhotos: [{ type: String, trim: true }],
    weddingDate: { type: Date, required: true, index: true },
    weddingTime: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    pincode: { type: String, required: true, trim: true },
    organizerId: { type: Schema.Types.ObjectId, ref: 'Organizer', index: true },
    referralCodeUsed: { type: String, uppercase: true, trim: true },
    brideFamilyId: { type: Schema.Types.ObjectId, ref: 'BrideFamily', index: true },
    groomFamilyId: { type: Schema.Types.ObjectId, ref: 'GroomFamily', index: true },
    hostFamilyId: { type: Schema.Types.ObjectId, ref: 'HostFamily', index: true },
    status: { type: String, enum: WEDDING_STATUSES, default: 'pending_approval', index: true },
    collectionStatus: { type: String, enum: ['open', 'closed'], default: 'open', index: true },
    reconciliationStatus: { type: String, enum: ['pending', 'reconciled'], default: 'pending' },
    settlementStatus: { type: String, enum: ['pending', 'partial', 'settled'], default: 'pending' },
    fulfillmentStatus: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    completedAt: { type: Date },
    approvalRemarks: { type: String, trim: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    reminderConfig: {
      daysBefore: { type: [Number], default: [7, 4, 1, 0] },
      channels: { type: [String], default: ['email', 'whatsapp'] },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isArchived: { type: Boolean, default: false, index: true },
  },
  { collection: 'weddings', timestamps: true }
);

weddingSchema.index({ status: 1, weddingDate: 1 });
weddingSchema.index({ brideName: 'text', groomName: 'text', venue: 'text', weddingCode: 'text' });

export const Wedding = mongoose.model<IWedding>('Wedding', weddingSchema);
