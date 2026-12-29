import { Schema, Document, Types } from 'mongoose';
import { APPROVAL_STATUSES, FamilySide } from '../constants/enums.js';

export interface IFamilyAccount extends Document {
  familyCode: string;
  familySide: FamilySide;
  userId?: Types.ObjectId;
  familyHeadName: string;
  contactPersonName: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  address?: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  assignedWeddings: Types.ObjectId[];
  approvalStatus: (typeof APPROVAL_STATUSES)[number];
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  accountStatus: 'active' | 'inactive' | 'suspended';
  bankDetails?: {
    accountHolderName?: string;
    bankName?: string;
    accountNumberMasked?: string;
    ifscCode?: string;
    upiId?: string;
  };
  kycVerified: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export function createFamilySchema(fixedSide: FamilySide, collectionName: string): Schema<IFamilyAccount> {
  return new Schema<IFamilyAccount>(
    {
      familyCode: { type: String, required: true, unique: true, trim: true, index: true },
      familySide: {
        type: String,
        enum: [fixedSide],
        default: fixedSide,
        required: true,
        immutable: true,
      },
      userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
      familyHeadName: { type: String, required: true, trim: true },
      contactPersonName: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true, index: true },
      alternatePhone: { type: String, trim: true },
      address: { type: String, trim: true },
      city: { type: String, trim: true },
      district: { type: String, trim: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true },
      assignedWeddings: [{ type: Schema.Types.ObjectId, ref: 'Wedding', index: true }],
      approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'pending', index: true },
      approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      approvedAt: { type: Date },
      accountStatus: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active', index: true },
      bankDetails: {
        accountHolderName: { type: String, trim: true },
        bankName: { type: String, trim: true },
        accountNumberMasked: { type: String, trim: true },
        ifscCode: { type: String, trim: true },
        upiId: { type: String, trim: true },
      },
      kycVerified: { type: Boolean, default: false },
      notes: { type: String, trim: true },
    },
    { collection: collectionName, timestamps: true }
  );
}
