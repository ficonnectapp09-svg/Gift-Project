import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide, REFUND_STATUSES, TRANSACTION_STATUSES } from '../constants/enums.js';

export interface ITravelContribution extends Document {
  contributionCode: string;
  travelGoalId: Types.ObjectId;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  guestId?: Types.ObjectId;
  contributorUserId?: Types.ObjectId;
  claimStatus: 'verified' | 'unclaimed' | 'claimed';
  contributorName: string;
  contributorPhone?: string;
  contributorEmail?: string;
  amount: number;
  paymentMethod: string;
  providerReference?: string;
  paymentTransactionId?: Types.ObjectId;
  status: (typeof TRANSACTION_STATUSES)[number];
  refundStatus: (typeof REFUND_STATUSES)[number];
  isConfirmed: boolean;
  isEligible: boolean;
  message?: string;
  contributedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const travelContributionSchema = new Schema<ITravelContribution>(
  {
    contributionCode: { type: String, required: true, unique: true, trim: true, index: true },
    travelGoalId: { type: Schema.Types.ObjectId, ref: 'TravelGoal', required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    guestId: { type: Schema.Types.ObjectId, ref: 'Guest', index: true },
    contributorUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    claimStatus: { type: String, enum: ['verified', 'unclaimed', 'claimed'], default: 'unclaimed', index: true },
    contributorName: { type: String, required: true, trim: true },
    contributorPhone: { type: String, trim: true },
    contributorEmail: { type: String, lowercase: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    paymentMethod: { type: String, required: true, trim: true },
    providerReference: { type: String, trim: true },
    paymentTransactionId: { type: Schema.Types.ObjectId, ref: 'PaymentTransaction' },
    status: { type: String, enum: TRANSACTION_STATUSES, default: 'pending', index: true },
    refundStatus: { type: String, enum: REFUND_STATUSES, default: 'none', index: true },
    isConfirmed: { type: Boolean, default: false, index: true },
    isEligible: { type: Boolean, default: true, index: true },
    message: { type: String, trim: true },
    contributedAt: { type: Date, default: Date.now, index: true },
  },
  { collection: 'travel_contributions', timestamps: true }
);

travelContributionSchema.index({ contributorUserId: 1, contributedAt: -1 });
travelContributionSchema.index({ weddingId: 1, familySide: 1, status: 1, contributedAt: -1 });
travelContributionSchema.index({ contributorPhone: 1 });
travelContributionSchema.index({ contributorEmail: 1 });

export const TravelContribution = mongoose.model<ITravelContribution>(
  'TravelContribution',
  travelContributionSchema
);
