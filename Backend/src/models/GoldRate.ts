import mongoose, { Schema, Document, Types } from 'mongoose';
import { GOLD_PURITIES } from '../constants/enums.js';

export interface IGoldRate extends Document {
  metalType: 'gold' | 'silver';
  purity: string;
  ratePerGram: number;
  ratePerSovereign: number;
  currency: string;
  source: string;
  effectiveAt: Date;
  isActive: boolean;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const goldRateSchema = new Schema<IGoldRate>(
  {
    metalType: { type: String, enum: ['gold', 'silver'], default: 'gold', index: true },
    purity: { type: String, required: true, trim: true, index: true },
    ratePerGram: { type: Number, required: true, min: 1 },
    ratePerSovereign: { type: Number, required: true, min: 8 },
    currency: { type: String, default: 'INR', uppercase: true },
    source: { type: String, required: true, trim: true },
    effectiveAt: { type: Date, default: Date.now, index: true },
    isActive: { type: Boolean, default: true, index: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'gold_rates', timestamps: true }
);

export const GoldRate = mongoose.model<IGoldRate>('GoldRate', goldRateSchema);
