import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface ISettlementRecord extends Document {
  settlementCode: string;
  settlementRequestId?: Types.ObjectId;
  beneficiaryType: 'bride_family' | 'groom_family' | 'host_family' | 'organizer' | 'vendor' | 'travel_partner';
  beneficiaryId: Types.ObjectId;
  weddingId?: Types.ObjectId;
  familySide?: FamilySide;
  grossAmount: number;
  feeAmount: number;
  taxAmount: number;
  netPayoutAmount: number;
  currency: string;
  payoutMode: 'neft' | 'rtgs' | 'imps' | 'upi' | 'razorpay_payout' | 'stripe_transfer';
  bankUtrOrProviderPayoutId?: string;
  bankAccountMasked?: string;
  payoutExecutionStatus:
    | 'pending_bank_transfer'
    | 'processing_with_bank'
    | 'bank_payout_confirmed'
    | 'failed';
  bankConfirmedAt?: Date;
  failureReason?: string;
  processedBy?: Types.ObjectId;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const settlementRecordSchema = new Schema<ISettlementRecord>(
  {
    settlementCode: { type: String, required: true, unique: true, trim: true, index: true },
    settlementRequestId: { type: Schema.Types.ObjectId, ref: 'SettlementRequest', index: true },
    beneficiaryType: {
      type: String,
      enum: ['bride_family', 'groom_family', 'host_family', 'organizer', 'vendor', 'travel_partner'],
      required: true,
      index: true,
    },
    beneficiaryId: { type: Schema.Types.ObjectId, required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, null], default: null },
    grossAmount: { type: Number, required: true, min: 1 },
    feeAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    netPayoutAmount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    payoutMode: {
      type: String,
      enum: ['neft', 'rtgs', 'imps', 'upi', 'razorpay_payout', 'stripe_transfer'],
      default: 'neft',
    },
    bankUtrOrProviderPayoutId: { type: String, trim: true, index: true },
    bankAccountMasked: { type: String, trim: true },
    payoutExecutionStatus: {
      type: String,
      enum: ['pending_bank_transfer', 'processing_with_bank', 'bank_payout_confirmed', 'failed'],
      default: 'pending_bank_transfer',
      index: true,
    },
    bankConfirmedAt: { type: Date },
    failureReason: { type: String, trim: true },
    processedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    remarks: { type: String, trim: true },
  },
  { collection: 'settlement_records', timestamps: true }
);

export const SettlementRecord = mongoose.model<ISettlementRecord>(
  'SettlementRecord',
  settlementRecordSchema
);
