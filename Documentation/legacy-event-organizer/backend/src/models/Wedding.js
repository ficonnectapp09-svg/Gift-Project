import mongoose from 'mongoose';

const weddingSchema = new mongoose.Schema(
  {
    weddingCode: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    referralCodeUsed: { type: String, uppercase: true, trim: true },
    brideName: { type: String, required: true, trim: true },
    groomName: { type: String, required: true, trim: true },
    brideFamilyId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReferredFamily', index: true },
    groomFamilyId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReferredFamily', index: true },
    weddingDate: { type: Date, required: true, index: true },
    weddingTime: { type: String, trim: true },
    venue: { type: String, required: true, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    status: {
      type: String,
      enum: ['draft', 'pending_approval', 'approved', 'upcoming', 'ongoing', 'completed', 'rejected', 'cancelled'],
      default: 'pending_approval',
      index: true,
    },
    approvedAt: { type: Date },
    isArchived: { type: Boolean, default: false, index: true },
  },
  { collection: 'weddings', timestamps: true }
);

export const Wedding = mongoose.model('Wedding', weddingSchema);
