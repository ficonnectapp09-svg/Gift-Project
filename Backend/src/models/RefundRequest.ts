import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IRefundRequest extends Document {
  refundCode: string;
  sourceModule: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' | 'payment_transaction';
  sourceRecordId: Types.ObjectId;
  paymentTransactionId?: Types.ObjectId;
  weddingId?: Types.ObjectId;
  familySide?: FamilySide;
  refundAmount: number;
  currency: string;
  reason: string;
  status: 'pending' | 'approved' | 'processing' | 'refunded' | 'rejected';
  providerRefundId?: string;
  requestedBy?: Types.ObjectId;
  processedBy?: Types.ObjectId;
  processedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const refundRequestSchema = new Schema<IRefundRequest>(
  {
    refundCode: { type: String, required: true, unique: true, trim: true, index: true },
    sourceModule: {
      type: String,
      enum: ['moi_transaction', 'gift_contribution', 'travel_contribution', 'payment_transaction'],
      required: true,
      index: true,
    },
    sourceRecordId: { type: Schema.Types.ObjectId, required: true, index: true },
    paymentTransactionId: { type: Schema.Types.ObjectId, ref: 'PaymentTransaction' },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, null], default: null },
    refundAmount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    reason: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'processing', 'refunded', 'rejected'],
      default: 'pending',
      index: true,
    },
    providerRefundId: { type: String, trim: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    processedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    processedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
  },
  { collection: 'refund_requests', timestamps: true }
);

export const RefundRequest = mongoose.model<IRefundRequest>('RefundRequest', refundRequestSchema);
