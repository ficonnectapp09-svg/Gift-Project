import mongoose from 'mongoose';

const platformFeeRuleSchema = new mongoose.Schema(
  {
    ruleCode: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    applicableModule: { type: String, enum: ['settlement', 'all'], default: 'settlement', index: true },
    feeType: { type: String, enum: ['percentage', 'fixed', 'hybrid'], required: true },
    percentageRate: { type: Number, default: 0, min: 0, max: 100 },
    fixedFee: { type: Number, default: 0, min: 0 },
    taxPercentage: { type: Number, default: 0, min: 0, max: 100 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'platform_fee_rules', timestamps: true }
);

export const PlatformFeeRule = mongoose.model('PlatformFeeRule', platformFeeRuleSchema);
