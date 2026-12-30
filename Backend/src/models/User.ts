import mongoose, { Schema, Document, Types } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  giftId?: string;
  passwordHash: string;
  userType: 'admin' | 'organizer' | 'bride_family' | 'groom_family' | 'host_family' | 'collection_executive' | 'guest';
  roleId?: Types.ObjectId;
  customPermissions: string[];
  deniedPermissions: string[];
  familySideScope?: 'bride' | 'groom' | 'host' | null;
  status: 'active' | 'inactive' | 'suspended';
  isDemo?: boolean;
  tokenVersion: number;
  lastLoginAt?: Date;
  avatarUrl?: string;
  dateOfBirth?: Date;
  alternatePhone?: string;
  familyName?: string;
  preferredLanguage?: 'en' | 'ta';
  savedEventSlugs?: string[];
  address?: {
    doorNumber?: string;
    street?: string;
    area?: string;
    village?: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  resetPasswordTokenHash?: string;
  resetPasswordExpiresAt?: Date;
  phoneVerified?: boolean;
  pendingPhone?: string;
  pendingPhoneOtpHash?: string;
  pendingPhoneOtpExpiresAt?: Date;
  preferences?: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    inAppNotifications: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, index: true },
    giftId: { type: String, unique: true, sparse: true, uppercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    userType: {
      type: String,
      enum: ['admin', 'organizer', 'bride_family', 'groom_family', 'host_family', 'collection_executive', 'guest'],
      default: 'admin',
      index: true,
    },
    roleId: { type: Schema.Types.ObjectId, ref: 'AdminRole', index: true },
    customPermissions: [{ type: String, trim: true }],
    deniedPermissions: [{ type: String, trim: true }],
    familySideScope: { type: String, enum: ['bride', 'groom', 'host', null], default: null },
    status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active', index: true },
    isDemo: { type: Boolean, default: false, index: true },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date },
    avatarUrl: { type: String, trim: true },
    dateOfBirth: { type: Date },
    alternatePhone: { type: String, trim: true },
    familyName: { type: String, trim: true },
    preferredLanguage: { type: String, enum: ['en', 'ta'], default: 'en' },
    savedEventSlugs: [{ type: String, trim: true }],
    address: {
      doorNumber: { type: String, trim: true },
      street: { type: String, trim: true },
      area: { type: String, trim: true },
      village: { type: String, trim: true },
      city: { type: String, trim: true },
      district: { type: String, trim: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true },
      country: { type: String, trim: true, default: 'India' },
    },
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpiresAt: { type: Date, select: false },
    phoneVerified: { type: Boolean, default: false },
    pendingPhone: { type: String, trim: true, select: false },
    pendingPhoneOtpHash: { type: String, select: false },
    pendingPhoneOtpExpiresAt: { type: Date, select: false },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: true },
      inAppNotifications: { type: Boolean, default: true },
    },
  },
  { collection: 'users', timestamps: true }
);

userSchema.index({ savedEventSlugs: 1 });

userSchema.pre('save', function ensureGiftId(next) {
  if (!this.giftId && this._id) {
    this.giftId = `GP-${String(this._id).slice(-8).toUpperCase()}`;
  }
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate: string): Promise<boolean> {
  if (!this.passwordHash || !candidate) {
    return false;
  }
  return bcrypt.compare(candidate, this.passwordHash);
};

export const User = mongoose.model<IUser>('User', userSchema);
