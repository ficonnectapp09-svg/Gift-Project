import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IReconciliationRecord extends Document {
  reconciliationCode: string;
  weddingId?: Types.ObjectId;
  periodStart: Date;
  periodEnd: Date;
  sourceChannel: 'digital_gateway' | 'cash_counter' | 'qr_collection' | 'all';
  expectedTotalAmount: number;
  recordedTotalAmount: number;
  varianceAmount: number;
  matchedCount: number;
  discrepancyCount: number;
  transactionIds: Types.ObjectId[];
  status: 'open' | 'matched' | 'discrepancy_flagged' | 'resolved';
  resolutionNotes?: string;
  reconciledBy?: Types.ObjectId;
  reconciledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reconciliationRecordSchema = new Schema<IReconciliationRecord>(
  {
    reconciliationCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', index: true },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    sourceChannel: {
      type: String,
      enum: ['digital_gateway', 'cash_counter', 'qr_collection', 'all'],
      default: 'all',
    },
    expectedTotalAmount: { type: Number, required: true, min: 0 },
    recordedTotalAmount: { type: Number, required: true, min: 0 },
    varianceAmount: { type: Number, required: true },
    matchedCount: { type: Number, default: 0, min: 0 },
    discrepancyCount: { type: Number, default: 0, min: 0 },
    transactionIds: [{ type: Schema.Types.ObjectId, ref: 'MoiTransaction' }],
    status: {
      type: String,
      enum: ['open', 'matched', 'discrepancy_flagged', 'resolved'],
      default: 'open',
      index: true,
    },
    resolutionNotes: { type: String, trim: true },
    reconciledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reconciledAt: { type: Date },
  },
  { collection: 'reconciliation_records', timestamps: true }
);

export const ReconciliationRecord = mongoose.model<IReconciliationRecord>(
  'ReconciliationRecord',
  reconciliationRecordSchema
);
