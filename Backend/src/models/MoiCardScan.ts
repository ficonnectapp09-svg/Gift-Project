import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IMoiCardScan extends Document {
  moiCardId: Types.ObjectId;
  cardId: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  scannedByUserId?: Types.ObjectId;
  collectionExecutiveId?: Types.ObjectId;
  verificationResult: 'valid' | 'inactive' | 'lost' | 'replaced' | 'invalid_signature';
  scanContext: 'counter_check' | 'guest_lookup' | 'payment_intent_init' | 'audit_verify';
  ipAddress?: string;
  userAgent?: string;
  remarks?: string;
  scannedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const moiCardScanSchema = new Schema<IMoiCardScan>(
  {
    moiCardId: { type: Schema.Types.ObjectId, ref: 'MoiCard', required: true, index: true },
    cardId: { type: String, required: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    scannedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    collectionExecutiveId: { type: Schema.Types.ObjectId, ref: 'CollectionExecutive' },
    verificationResult: {
      type: String,
      enum: ['valid', 'inactive', 'lost', 'replaced', 'invalid_signature'],
      required: true,
      index: true,
    },
    scanContext: {
      type: String,
      enum: ['counter_check', 'guest_lookup', 'payment_intent_init', 'audit_verify'],
      default: 'counter_check',
    },
    ipAddress: { type: String, trim: true },
    userAgent: { type: String, trim: true },
    remarks: { type: String, trim: true },
    scannedAt: { type: Date, default: Date.now, index: true },
  },
  { collection: 'moi_card_scans', timestamps: true }
);

export const MoiCardScan = mongoose.model<IMoiCardScan>('MoiCardScan', moiCardScanSchema);
