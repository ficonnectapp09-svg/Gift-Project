import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface ISettlementRequest extends Document {
  requestCode: string;
  beneficiaryType: 'bride_family' | 'groom_family' | 'host_family' | 'organizer' | 'vendor' | 'travel_partner';
  beneficiaryId: Types.ObjectId;
  weddingId?: Types.ObjectId;
  familySide?: FamilySide;
  requestedAmount: number;
  platformFeeDeducted: number;
  taxDeducted: number;
  netPayableAmount: number;
  currency: string;
  sourceTransactionIds: Types.ObjectId[];
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'settled';
  requestedBy?: Types.ObjectId;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const settlementRequestSchema = new Schema<ISettlementRequest>(
  {
    requestCode: { type: String, required: true, unique: true, trim: true, index: true },
    beneficiaryType: {
      type: String,
      enum: ['bride_family', 'groom_family', 'host_family', 'organizer', 'vendor', 'travel_partner'],
      required: true,
      index: true,
    },
    beneficiaryId: { type: Schema.Types.ObjectId, required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, null], default: null },
    requestedAmount: { type: Number, required: true, min: 1 },
    platformFeeDeducted: { type: Number, default: 0, min: 0 },
    taxDeducted: { type: Number, default: 0, min: 0 },
    netPayableAmount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    sourceTransactionIds: [{ type: Schema.Types.ObjectId }],
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected', 'settled'],
      default: 'pending',
      index: true,
    },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    remarks: { type: String, trim: true },
  },
  { collection: 'settlement_requests', timestamps: true }
);

export const SettlementRequest = mongoose.model<ISettlementRequest>(
  'SettlementRequest',
  settlementRequestSchema
);
