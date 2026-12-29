import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema(
  {
    requestCode: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    requestedAmount: { type: Number, required: true, min: 1 },
    platformFeeDeducted: { type: Number, default: 0, min: 0 },
    taxDeducted: { type: Number, default: 0, min: 0 },
    netPayableAmount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    sourceCommissionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Commission' }],
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected', 'settled'],
      default: 'pending',
      index: true,
    },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    remarks: { type: String, trim: true },
  },
  { collection: 'settlement_requests', timestamps: true }
);

export const Settlement = mongoose.model('Settlement', settlementSchema);
