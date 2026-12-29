import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface ICollectionQr extends Document {
  qrCodeId: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  publicSlug: string;
  qrTokenId: string;
  qrPayload: string;
  status: 'active' | 'blocked' | 'replaced';
  scanCount: number;
  lastScannedAt?: Date;
  blockedAt?: Date;
  blockReason?: string;
  replacedByQrId?: Types.ObjectId;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const collectionQrSchema = new Schema<ICollectionQr>(
  {
    qrCodeId: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    publicSlug: { type: String, required: true, unique: true, trim: true, index: true },
    qrTokenId: { type: String, required: true, unique: true, trim: true, index: true },
    qrPayload: { type: String, required: true, trim: true },
    status: { type: String, enum: ['active', 'blocked', 'replaced'], default: 'active', index: true },
    scanCount: { type: Number, default: 0, min: 0 },
    lastScannedAt: { type: Date },
    blockedAt: { type: Date },
    blockReason: { type: String, trim: true },
    replacedByQrId: { type: Schema.Types.ObjectId, ref: 'CollectionQr' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'collection_qrs', timestamps: true }
);

collectionQrSchema.index(
  { weddingId: 1, familySide: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
    name: 'uniq_active_collection_qr_per_family_event',
  }
);

export const CollectionQr = mongoose.model<ICollectionQr>('CollectionQr', collectionQrSchema);
