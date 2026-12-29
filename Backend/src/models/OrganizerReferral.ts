import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IOrganizerReferral extends Document {
  organizerId: Types.ObjectId;
  referralCode: string;
  weddingId?: Types.ObjectId;
  referredEmail?: string;
  referredPhone?: string;
  referredContactName?: string;
  familySide?: 'bride' | 'groom';
  status: 'clicked' | 'registered' | 'wedding_created' | 'wedding_approved' | 'qualified' | 'rejected';
  qualifiedAt?: Date;
  rejectionReason?: string;
  notes?: string;
  followUpNotes?: { note: string; createdAt: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

const organizerReferralSchema = new Schema<IOrganizerReferral>(
  {
    organizerId: { type: Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    referralCode: { type: String, required: true, uppercase: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    referredEmail: { type: String, lowercase: true, trim: true },
    referredPhone: { type: String, trim: true },
    referredContactName: { type: String, trim: true },
    familySide: { type: String, enum: ['bride', 'groom'] },
    status: {
      type: String,
      enum: ['clicked', 'registered', 'wedding_created', 'wedding_approved', 'qualified', 'rejected'],
      default: 'registered',
      index: true,
    },
    qualifiedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    notes: { type: String, trim: true },
    followUpNotes: [
      {
        note: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { collection: 'organizer_referrals', timestamps: true }
);

organizerReferralSchema.index({ organizerId: 1, weddingId: 1 }, { unique: true, sparse: true });

export const OrganizerReferral = mongoose.model<IOrganizerReferral>('OrganizerReferral', organizerReferralSchema);
