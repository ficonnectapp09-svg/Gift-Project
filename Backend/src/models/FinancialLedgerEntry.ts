import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IFinancialLedgerEntry extends Document {
  entryCode: string;
  weddingId?: Types.ObjectId;
  familySide?: FamilySide;
  accountType: 'platform_revenue' | 'family_payable' | 'organizer_payable' | 'vendor_payable' | 'escrow_clearing' | 'refund_liability';
  entityId?: Types.ObjectId;
  entryType: 'credit' | 'debit';
  category:
    | 'moi_collection'
    | 'platform_fee'
    | 'tax'
    | 'organizer_commission'
    | 'gift_contribution'
    | 'travel_contribution'
    | 'settlement_payout'
    | 'refund'
    | 'reversal_adjustment';
  amount: number;
  currency: string;
  referenceModel: string;
  referenceId: Types.ObjectId;
  description: string;
  isSettledInBank: boolean;
  createdBy?: Types.ObjectId;
  postedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const financialLedgerEntrySchema = new Schema<IFinancialLedgerEntry>(
  {
    entryCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, null], default: null, index: true },
    accountType: {
      type: String,
      enum: ['platform_revenue', 'family_payable', 'organizer_payable', 'vendor_payable', 'escrow_clearing', 'refund_liability'],
      required: true,
      index: true,
    },
    entityId: { type: Schema.Types.ObjectId, index: true },
    entryType: { type: String, enum: ['credit', 'debit'], required: true },
    category: {
      type: String,
      enum: [
        'moi_collection',
        'platform_fee',
        'tax',
        'organizer_commission',
        'gift_contribution',
        'travel_contribution',
        'settlement_payout',
        'refund',
        'reversal_adjustment',
      ],
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    referenceModel: { type: String, required: true, trim: true },
    referenceId: { type: Schema.Types.ObjectId, required: true, index: true },
    description: { type: String, required: true, trim: true },
    isSettledInBank: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    postedAt: { type: Date, default: Date.now, index: true },
  },
  { collection: 'financial_ledger_entries', timestamps: true }
);

function rejectLedgerMutation(next: (err?: Error) => void) {
  next(new Error('Financial ledger entries are immutable. Post a reversal_adjustment entry instead.'));
}

financialLedgerEntrySchema.pre('updateOne', rejectLedgerMutation);
financialLedgerEntrySchema.pre('findOneAndUpdate', rejectLedgerMutation);
financialLedgerEntrySchema.pre('deleteOne', rejectLedgerMutation);
financialLedgerEntrySchema.pre('deleteMany', rejectLedgerMutation);

export const FinancialLedgerEntry = mongoose.model<IFinancialLedgerEntry>(
  'FinancialLedgerEntry',
  financialLedgerEntrySchema
);
