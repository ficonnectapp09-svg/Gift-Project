import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  FAMILY_SIDES,
  FamilySide,
  MOI_PAYMENT_METHODS,
  MOI_TRANSACTION_CATEGORIES,
  REFUND_STATUSES,
  SETTLEMENT_STATUSES,
  TRANSACTION_STATUSES,
} from '../constants/enums.js';

export interface IMoiTransaction extends Document {
  transactionId: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  guestId?: Types.ObjectId;
  contributorName: string;
  contributorPhone?: string;
  contributorCity?: string;
  moiCardId?: Types.ObjectId;
  cardCode?: string;
  collectionExecutiveId?: Types.ObjectId;
  amount: number;
  currency: string;
  category: (typeof MOI_TRANSACTION_CATEGORIES)[number];
  paymentMethod: (typeof MOI_PAYMENT_METHODS)[number];
  providerName?: string;
  providerReference?: string;
  paymentTransactionId?: Types.ObjectId;
  transactionStatus: (typeof TRANSACTION_STATUSES)[number];
  refundStatus: (typeof REFUND_STATUSES)[number];
  settlementStatus: (typeof SETTLEMENT_STATUSES)[number];
  reconciliationStatus: 'unreconciled' | 'matched' | 'discrepancy' | 'resolved';
  reconciliationRecordId?: Types.ObjectId;
  acknowledgedByFamily: boolean;
  acknowledgedAt?: Date;
  recordedBy?: Types.ObjectId;
  contributorUserId?: Types.ObjectId;
  claimStatus: 'verified' | 'unclaimed' | 'claimed';
  transactedAt: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const moiTransactionSchema = new Schema<IMoiTransaction>(
  {
    transactionId: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    guestId: { type: Schema.Types.ObjectId, ref: 'Guest', index: true },
    contributorName: { type: String, required: true, trim: true },
    contributorPhone: { type: String, trim: true },
    contributorCity: { type: String, trim: true },
    moiCardId: { type: Schema.Types.ObjectId, ref: 'MoiCard', index: true },
    cardCode: { type: String, trim: true },
    collectionExecutiveId: { type: Schema.Types.ObjectId, ref: 'CollectionExecutive', index: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    category: { type: String, enum: MOI_TRANSACTION_CATEGORIES, required: true, index: true },
    paymentMethod: { type: String, enum: MOI_PAYMENT_METHODS, required: true, index: true },
    providerName: { type: String, trim: true },
    providerReference: { type: String, trim: true, index: true },
    paymentTransactionId: { type: Schema.Types.ObjectId, ref: 'PaymentTransaction' },
    transactionStatus: { type: String, enum: TRANSACTION_STATUSES, default: 'pending', index: true },
    refundStatus: { type: String, enum: REFUND_STATUSES, default: 'none', index: true },
    settlementStatus: { type: String, enum: SETTLEMENT_STATUSES, default: 'unsettled', index: true },
    reconciliationStatus: {
      type: String,
      enum: ['unreconciled', 'matched', 'discrepancy', 'resolved'],
      default: 'unreconciled',
      index: true,
    },
    reconciliationRecordId: { type: Schema.Types.ObjectId, ref: 'ReconciliationRecord' },
    acknowledgedByFamily: { type: Boolean, default: false },
    acknowledgedAt: { type: Date },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    contributorUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    claimStatus: { type: String, enum: ['verified', 'unclaimed', 'claimed'], default: 'unclaimed', index: true },
    transactedAt: { type: Date, default: Date.now, index: true },
    notes: { type: String, trim: true },
  },
  { collection: 'moi_transactions', timestamps: true }
);

moiTransactionSchema.index({ weddingId: 1, familySide: 1, transactionStatus: 1, transactedAt: -1 });
moiTransactionSchema.index({ contributorUserId: 1, transactedAt: -1 });
moiTransactionSchema.index({ recordedBy: 1, transactedAt: -1 });
moiTransactionSchema.index({ contributorPhone: 1, transactedAt: -1 });
moiTransactionSchema.index({ transactionStatus: 1, refundStatus: 1, category: 1, transactedAt: -1 });

// Financial integrity safeguard: prevent deleting transactions via Mongoose delete hooks
moiTransactionSchema.pre('deleteOne', function blockDelete(next) {
  next(new Error('Financial integrity policy: Moi transactions cannot be deleted.'));
});
moiTransactionSchema.pre('deleteMany', function blockDeleteMany(next) {
  next(new Error('Financial integrity policy: Moi transactions cannot be bulk deleted.'));
});

export const MoiTransaction = mongoose.model<IMoiTransaction>('MoiTransaction', moiTransactionSchema);
