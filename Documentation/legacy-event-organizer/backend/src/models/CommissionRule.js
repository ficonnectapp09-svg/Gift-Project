import mongoose from 'mongoose';

const commissionRuleSchema = new mongoose.Schema(
  {
    ruleCode: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    calculationType: { type: String, enum: ['percentage', 'fixed', 'hybrid'], required: true },
    percentageRate: { type: Number, default: 0, min: 0, max: 100 },
    fixedAmount: { type: Number, default: 0, min: 0 },
    minEligibleAmount: { type: Number, default: 0, min: 0 },
    maxCommissionCap: { type: Number, min: 0 },
    eligibleWeddingStatuses: { type: [String], default: ['approved', 'upcoming', 'ongoing', 'completed'] },
    requiresKycVerified: { type: Boolean, default: false },
    isDefault: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'commission_rules', timestamps: true }
);

export const CommissionRule = mongoose.model('CommissionRule', commissionRuleSchema);
