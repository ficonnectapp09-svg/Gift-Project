import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const organizerSchema = new mongoose.Schema(
  {
    organizerCode: { type: String, required: true, unique: true, trim: true, index: true },
    fullName: { type: String, required: true, trim: true },
    companyName: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    city: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    address: { type: String, trim: true },
    pincode: { type: String, trim: true },
    profilePhotoUrl: { type: String, trim: true },
    referralCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    commissionRuleId: { type: mongoose.Schema.Types.ObjectId, ref: 'CommissionRule' },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    kycVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    bankDetails: {
      accountHolderName: { type: String, trim: true },
      bankName: { type: String, trim: true },
      accountNumberMasked: { type: String, trim: true },
      ifscCode: { type: String, trim: true },
      upiId: { type: String, trim: true },
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: true },
      inAppNotifications: { type: Boolean, default: true },
    },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date },
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpiresAt: { type: Date, select: false },
  },
  { collection: 'organizers', timestamps: true }
);

organizerSchema.methods.comparePassword = async function comparePassword(candidate) {
  if (!this.passwordHash || !candidate) return false;
  return bcrypt.compare(candidate, this.passwordHash);
};

export const Organizer = mongoose.model('Organizer', organizerSchema);
