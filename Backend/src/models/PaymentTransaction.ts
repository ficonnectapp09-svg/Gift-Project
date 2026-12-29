import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide, TRANSACTION_STATUSES } from '../constants/enums.js';

export interface IPaymentTransaction extends Document {
  paymentCode: string;
  weddingId?: Types.ObjectId;
  familySide?: FamilySide;
  sourceModule: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' | 'invitation_order';
  sourceRecordId?: Types.ObjectId;
  provider: 'razorpay' | 'stripe' | 'cash_counter' | 'bank_transfer';
  providerOrderId?: string;
  providerPaymentId?: string;
  providerSignature?: string;
  webhookEventId?: string;
  webhookVerified: boolean;
  grossAmount: number;
  platformFeeAmount: number;
  taxAmount: number;
  netAmount: number;
  currency: string;
  status: (typeof TRANSACTION_STATUSES)[number];
  rawPayload?: Record<string, unknown>;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    paymentCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, null], default: null },
    sourceModule: {
      type: String,
      enum: ['moi_transaction', 'gift_contribution', 'travel_contribution', 'invitation_order'],
      required: true,
      index: true,
    },
    sourceRecordId: { type: Schema.Types.ObjectId, index: true },
    provider: {
      type: String,
      enum: ['razorpay', 'stripe', 'cash_counter', 'bank_transfer'],
      required: true,
      index: true,
    },
    providerOrderId: { type: String, trim: true, index: true },
    providerPaymentId: { type: String, trim: true, sparse: true, unique: true },
    providerSignature: { type: String, trim: true },
    webhookEventId: { type: String, trim: true, sparse: true, unique: true },
    webhookVerified: { type: Boolean, default: false, index: true },
    grossAmount: { type: Number, required: true, min: 0 },
    platformFeeAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    netAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    status: { type: String, enum: TRANSACTION_STATUSES, default: 'pending', index: true },
    rawPayload: { type: Schema.Types.Mixed },
    verifiedAt: { type: Date },
  },
  { collection: 'payment_transactions', timestamps: true }
);

export const PaymentTransaction = mongoose.model<IPaymentTransaction>(
  'PaymentTransaction',
  paymentTransactionSchema
);
