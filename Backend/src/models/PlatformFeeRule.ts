import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPlatformFeeRule extends Document {
  ruleCode: string;
  name: string;
  applicableModule: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' | 'settlement' | 'all';
  feeType: 'percentage' | 'fixed' | 'hybrid';
  percentageRate: number;
  fixedFee: number;
  taxPercentage: number;
  minFee?: number;
  maxFee?: number;
  isActive: boolean;
  effectiveFrom: Date;
  effectiveTo?: Date;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const platformFeeRuleSchema = new Schema<IPlatformFeeRule>(
  {
    ruleCode: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    applicableModule: {
      type: String,
      enum: ['moi_transaction', 'gift_contribution', 'travel_contribution', 'settlement', 'all'],
      default: 'all',
      index: true,
    },
    feeType: { type: String, enum: ['percentage', 'fixed', 'hybrid'], required: true },
    percentageRate: { type: Number, default: 0, min: 0, max: 100 },
    fixedFee: { type: Number, default: 0, min: 0 },
    taxPercentage: { type: Number, default: 18, min: 0, max: 100 },
    minFee: { type: Number, min: 0 },
    maxFee: { type: Number, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'platform_fee_rules', timestamps: true }
);

export const PlatformFeeRule = mongoose.model<IPlatformFeeRule>('PlatformFeeRule', platformFeeRuleSchema);
