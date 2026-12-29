import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IMoiCardBatch extends Document {
  batchCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  templateName: string;
  cardColorHex: string;
  accentColorHex: string;
  quantity: number;
  generatedCount: number;
  collectionQrId?: Types.ObjectId;
  jobStatus: 'queued' | 'processing' | 'completed' | 'failed';
  serialPrefix: string;
  serialStart: number;
  serialEnd: number;
  status: 'generated' | 'printed' | 'issued' | 'cancelled';
  generatedBy?: Types.ObjectId;
  printedAt?: Date;
  issuedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const moiCardBatchSchema = new Schema<IMoiCardBatch>(
  {
    batchCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId },
    templateName: { type: String, required: true, trim: true },
    cardColorHex: { type: String, required: true, trim: true },
    accentColorHex: { type: String, default: '#ffffff', trim: true },
    quantity: { type: Number, required: true, min: 1 },
    generatedCount: { type: Number, default: 0, min: 0 },
    collectionQrId: { type: Schema.Types.ObjectId, ref: 'CollectionQr' },
    jobStatus: { type: String, enum: ['queued', 'processing', 'completed', 'failed'], default: 'completed', index: true },
    serialPrefix: { type: String, required: true, trim: true },
    serialStart: { type: Number, required: true, min: 1 },
    serialEnd: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ['generated', 'printed', 'issued', 'cancelled'], default: 'generated', index: true },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    printedAt: { type: Date },
    issuedAt: { type: Date },
    notes: { type: String, trim: true },
  },
  { collection: 'moi_card_batches', timestamps: true }
);

export const MoiCardBatch = mongoose.model<IMoiCardBatch>('MoiCardBatch', moiCardBatchSchema);
