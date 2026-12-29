import mongoose, { Schema, Document } from 'mongoose';
import { APPROVAL_STATUSES } from '../constants/enums.js';

export interface ITravelPartner extends Document {
  partnerCode: string;
  agencyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  city?: string;
  state?: string;
  country?: string;
  licenseNumber?: string;
  specialties: string[];
  approvalStatus: (typeof APPROVAL_STATUSES)[number];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const travelPartnerSchema = new Schema<ITravelPartner>(
  {
    partnerCode: { type: String, required: true, unique: true, trim: true, index: true },
    agencyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, default: 'India', trim: true },
    licenseNumber: { type: String, trim: true },
    specialties: [{ type: String, trim: true }],
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'approved', index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'travel_partners', timestamps: true }
);

export const TravelPartner = mongoose.model<ITravelPartner>('TravelPartner', travelPartnerSchema);
