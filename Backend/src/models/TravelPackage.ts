import mongoose, { Schema, Document, Types } from 'mongoose';
import { TRAVEL_PACKAGE_TYPES } from '../constants/enums.js';

export interface ITravelPackage extends Document {
  packageCode: string;
  partnerId: Types.ObjectId;
  title: string;
  packageType: (typeof TRAVEL_PACKAGE_TYPES)[number];
  destination: string;
  durationDays: number;
  durationNights: number;
  basePrice: number;
  currency: string;
  isOpenDateEligible: boolean;
  inclusions: string[];
  exclusions: string[];
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const travelPackageSchema = new Schema<ITravelPackage>(
  {
    packageCode: { type: String, required: true, unique: true, trim: true, index: true },
    partnerId: { type: Schema.Types.ObjectId, ref: 'TravelPartner', required: true, index: true },
    title: { type: String, required: true, trim: true },
    packageType: { type: String, enum: TRAVEL_PACKAGE_TYPES, required: true, index: true },
    destination: { type: String, required: true, trim: true },
    durationDays: { type: Number, required: true, min: 1 },
    durationNights: { type: Number, required: true, min: 0 },
    basePrice: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    isOpenDateEligible: { type: Boolean, default: false },
    inclusions: [{ type: String, trim: true }],
    exclusions: [{ type: String, trim: true }],
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'travel_packages', timestamps: true }
);

export const TravelPackage = mongoose.model<ITravelPackage>('TravelPackage', travelPackageSchema);
