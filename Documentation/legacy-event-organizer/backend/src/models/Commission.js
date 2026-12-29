import mongoose from 'mongoose';

const commissionSchema = new mongoose.Schema(
  {
    commissionCode: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    weddingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    referralId: { type: mongoose.Schema.Types.ObjectId, ref: 'OrganizerReferral' },
    commissionRuleId: { type: mongoose.Schema.Types.ObjectId, ref: 'CommissionRule', required: true },
    basisAmount: { type: Number, required: true, min: 0 },
    calculatedAmount: { type: Number, required: true, min: 0 },
    ruleSnapshot: {
      name: { type: String, required: true },
      calculationType: { type: String, enum: ['percentage', 'fixed', 'hybrid'], required: true },
      percentageRate: { type: Number, default: 0 },
      fixedAmount: { type: Number, default: 0 },
      minEligibleAmount: { type: Number, default: 0 },
    },
    eligibilityStatus: {
      type: String,
      enum: ['pending', 'eligible', 'approved', 'ineligible'],
      default: 'pending',
      index: true,
    },
    settlementStatus: {
      type: String,
      enum: ['unsettled', 'requested', 'processing', 'settled'],
      default: 'unsettled',
      index: true,
    },
    settlementRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    approvedAt: { type: Date },
    remarks: { type: String, trim: true },
  },
  { collection: 'organizer_commissions', timestamps: true }
);

export const Commission = mongoose.model('Commission', commissionSchema);
