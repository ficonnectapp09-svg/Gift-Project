import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    settlementCode: { type: String, required: true, unique: true, trim: true, index: true },
    settlementRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Settlement', index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    grossAmount: { type: Number, required: true, min: 1 },
    feeAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    netPayoutAmount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    payoutMode: {
      type: String,
      enum: ['neft', 'rtgs', 'imps', 'upi', 'razorpay_payout', 'stripe_transfer'],
      default: 'neft',
    },
    bankUtrOrProviderPayoutId: { type: String, trim: true, index: true },
    bankAccountMasked: { type: String, trim: true },
    payoutExecutionStatus: {
      type: String,
      enum: ['pending_bank_transfer', 'processing_with_bank', 'bank_payout_confirmed', 'failed'],
      default: 'pending_bank_transfer',
      index: true,
    },
    bankConfirmedAt: { type: Date },
    failureReason: { type: String, trim: true },
  },
  { collection: 'settlement_records', timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);
