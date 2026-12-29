import mongoose, { Schema, Document } from 'mongoose';
import { APPROVAL_STATUSES } from '../constants/enums.js';

export interface IVendor extends Document {
  vendorCode: string;
  businessName: string;
  contactName: string;
  vendorType: 'gift_supplier' | 'gold_jeweller' | 'electronics_retailer' | 'furniture_store' | 'printer' | 'courier' | 'general';
  email: string;
  phone: string;
  gstNumber?: string;
  city?: string;
  state?: string;
  bankDetails?: {
    accountHolderName?: string;
    bankName?: string;
    accountNumberMasked?: string;
    ifscCode?: string;
  };
  approvalStatus: (typeof APPROVAL_STATUSES)[number];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vendorSchema = new Schema<IVendor>(
  {
    vendorCode: { type: String, required: true, unique: true, trim: true, index: true },
    businessName: { type: String, required: true, trim: true },
    contactName: { type: String, required: true, trim: true },
    vendorType: {
      type: String,
      enum: ['gift_supplier', 'gold_jeweller', 'electronics_retailer', 'furniture_store', 'printer', 'courier', 'general'],
      default: 'gift_supplier',
      index: true,
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    gstNumber: { type: String, uppercase: true, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    bankDetails: {
      accountHolderName: { type: String, trim: true },
      bankName: { type: String, trim: true },
      accountNumberMasked: { type: String, trim: true },
      ifscCode: { type: String, trim: true },
    },
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'approved', index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'vendors', timestamps: true }
);

export const Vendor = mongoose.model<IVendor>('Vendor', vendorSchema);
