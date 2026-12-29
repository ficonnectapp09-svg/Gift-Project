import mongoose from 'mongoose';

const referredFamilySchema = new mongoose.Schema(
  {
    familyCode: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    referralId: { type: mongoose.Schema.Types.ObjectId, ref: 'OrganizerReferral', index: true },
    familySide: { type: String, enum: ['bride', 'groom'], required: true, index: true },
    familyHeadName: { type: String, required: true, trim: true },
    contactPersonName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    city: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    kycVerified: { type: Boolean, default: false },
  },
  { collection: 'referred_families', timestamps: true }
);

export const ReferredFamily = mongoose.model('ReferredFamily', referredFamilySchema);
