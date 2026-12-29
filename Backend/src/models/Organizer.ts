import mongoose, { Schema, Document, Types } from 'mongoose';
import { APPROVAL_STATUSES } from '../constants/enums.js';

export interface IOrganizer extends Document {
  organizerCode: string;
  userId?: Types.ObjectId;
  fullName: string;
  companyName?: string;
  email: string;
  phone: string;
  city?: string;
  district?: string;
  state?: string;
  address?: string;
  pincode?: string;
  profilePhotoUrl?: string;
  referralCode: string;
  commissionRuleId?: Types.ObjectId;
  approvalStatus: (typeof APPROVAL_STATUSES)[number];
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  rejectionReason?: string;
  bankDetails?: {
    accountHolderName?: string;
    bankName?: string;
    accountNumberMasked?: string;
    ifscCode?: string;
    upiId?: string;
  };
  kycVerified: boolean;
  isActive: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const organizerSchema = new Schema<IOrganizer>(
  {
    organizerCode: { type: String, required: true, unique: true, trim: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    fullName: { type: String, required: true, trim: true },
    companyName: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    city: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    address: { type: String, trim: true },
    pincode: { type: String, trim: true },
    profilePhotoUrl: { type: String, trim: true },
    referralCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    commissionRuleId: { type: Schema.Types.ObjectId, ref: 'CommissionRule' },
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'pending', index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    bankDetails: {
      accountHolderName: { type: String, trim: true },
      bankName: { type: String, trim: true },
      accountNumberMasked: { type: String, trim: true },
      ifscCode: { type: String, trim: true },
      upiId: { type: String, trim: true },
    },
    kycVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    notes: { type: String, trim: true },
  },
  { collection: 'organizers', timestamps: true }
);

export const Organizer = mongoose.model<IOrganizer>('Organizer', organizerSchema);
