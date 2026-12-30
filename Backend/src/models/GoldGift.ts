import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide, GOLD_GIFT_STATUSES, GOLD_PURITIES } from '../constants/enums.js';

export interface IGoldGift extends Document {
  giftCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  contributorId?: Types.ObjectId;
  donorName: string;
  donorPhone?: string;
  giftMode: 'physical' | 'monetary';
  metalType: 'gold' | 'silver';
  itemName: string;
  purity: string;
  targetWeightGrams?: number;
  contributionAmount?: number;
  ratePerGramUsed?: number;
  rateSource?: string;
  rateTimestamp?: Date;
  estimatedWeightGrams?: number;
  actualPurchasedWeightGrams?: number;
  applicableCharges?: number;
  purchaseInvoiceUrl?: string;
  status: (typeof GOLD_GIFT_STATUSES)[number];
  notes?: string;
  recordedBy?: Types.ObjectId;
  contributorUserId?: Types.ObjectId;
  claimStatus: 'verified' | 'unclaimed' | 'claimed';
  moiTransactionId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const goldGiftSchema = new Schema<IGoldGift>(
  {
    giftCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    contributorId: { type: Schema.Types.ObjectId, ref: 'Contributor', index: true },
    donorName: { type: String, required: true, trim: true },
    donorPhone: { type: String, trim: true },
    giftMode: { type: String, enum: ['physical', 'monetary'], required: true, default: 'monetary' },
    metalType: { type: String, enum: ['gold', 'silver'], default: 'gold', index: true },
    itemName: { type: String, required: true, trim: true },
    purity: { type: String, default: '22k', trim: true },
    targetWeightGrams: { type: Number, min: 0 },
    contributionAmount: { type: Number, min: 0 },
    ratePerGramUsed: { type: Number, min: 0 },
    rateSource: { type: String, trim: true },
    rateTimestamp: { type: Date },
    estimatedWeightGrams: { type: Number, min: 0 },
    actualPurchasedWeightGrams: { type: Number, min: 0 },
    applicableCharges: { type: Number, default: 0, min: 0 },
    purchaseInvoiceUrl: { type: String, trim: true },
    status: { type: String, enum: GOLD_GIFT_STATUSES, default: 'pledged', index: true },
    notes: { type: String, trim: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    contributorUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    claimStatus: { type: String, enum: ['verified', 'unclaimed', 'claimed'], default: 'unclaimed', index: true },
    moiTransactionId: { type: Schema.Types.ObjectId, ref: 'MoiTransaction', index: true },
  },
  { collection: 'gold_gifts', timestamps: true }
);

goldGiftSchema.index({ weddingId: 1, familySide: 1, createdAt: -1 });
goldGiftSchema.index({ contributorUserId: 1, createdAt: -1 });
goldGiftSchema.index({ recordedBy: 1, createdAt: -1 });
goldGiftSchema.index({ donorPhone: 1, createdAt: -1 });

export const GoldGift = mongoose.model<IGoldGift>('GoldGift', goldGiftSchema);
