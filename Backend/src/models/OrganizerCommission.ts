import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IOrganizerCommission extends Document {
  commissionCode: string;
  organizerId: Types.ObjectId;
  weddingId: Types.ObjectId;
  referralId?: Types.ObjectId;
  commissionRuleId: Types.ObjectId;
  basisAmount: number;
  calculatedAmount: number;
  ruleSnapshot: {
    name: string;
    calculationType: 'percentage' | 'fixed' | 'hybrid';
    percentageRate: number;
    fixedAmount: number;
    minEligibleAmount: number;
  };
  eligibilityStatus: 'pending' | 'eligible' | 'approved' | 'ineligible';
  settlementStatus: 'unsettled' | 'requested' | 'processing' | 'settled';
  settlementRecordId?: Types.ObjectId;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const organizerCommissionSchema = new Schema<IOrganizerCommission>(
  {
    commissionCode: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    referralId: { type: Schema.Types.ObjectId, ref: 'OrganizerReferral' },
    commissionRuleId: { type: Schema.Types.ObjectId, ref: 'CommissionRule', required: true },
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
    settlementRecordId: { type: Schema.Types.ObjectId, ref: 'SettlementRecord' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    remarks: { type: String, trim: true },
  },
  { collection: 'organizer_commissions', timestamps: true }
);

organizerCommissionSchema.index({ organizerId: 1, eligibilityStatus: 1, settlementStatus: 1, createdAt: -1 });
organizerCommissionSchema.index({ organizerId: 1, weddingId: 1 });

export const OrganizerCommission = mongoose.model<IOrganizerCommission>(
  'OrganizerCommission',
  organizerCommissionSchema
);
