import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICommissionRule extends Document {
  ruleCode: string;
  name: string;
  description?: string;
  calculationType: 'percentage' | 'fixed' | 'hybrid';
  percentageRate: number;
  fixedAmount: number;
  minEligibleAmount: number;
  maxCommissionCap?: number;
  eligibleWeddingStatuses: string[];
  requiresKycVerified: boolean;
  effectiveFrom: Date;
  effectiveTo?: Date;
  isDefault: boolean;
  isActive: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const commissionRuleSchema = new Schema<ICommissionRule>(
  {
    ruleCode: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    calculationType: { type: String, enum: ['percentage', 'fixed', 'hybrid'], required: true },
    percentageRate: { type: Number, default: 0, min: 0, max: 100 },
    fixedAmount: { type: Number, default: 0, min: 0 },
    minEligibleAmount: { type: Number, default: 0, min: 0 },
    maxCommissionCap: { type: Number, min: 0 },
    eligibleWeddingStatuses: {
      type: [String],
      default: ['approved', 'upcoming', 'ongoing', 'completed'],
    },
    requiresKycVerified: { type: Boolean, default: false },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date },
    isDefault: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'commission_rules', timestamps: true }
);

export const CommissionRule = mongoose.model<ICommissionRule>('CommissionRule', commissionRuleSchema);
