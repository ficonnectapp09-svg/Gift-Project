import mongoose from 'mongoose';

const organizerReferralSchema = new mongoose.Schema(
  {
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    referralCode: { type: String, required: true, uppercase: true, trim: true, index: true },
    weddingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wedding', index: true },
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

export const OrganizerReferral = mongoose.model('OrganizerReferral', organizerReferralSchema);
