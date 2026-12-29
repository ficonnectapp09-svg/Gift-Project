import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide, MOI_CARD_STATUSES } from '../constants/enums.js';

export interface IMoiCard extends Document {
  cardId: string;
  serialNumber: string;
  batchId: Types.ObjectId;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  assignedGuestId?: Types.ObjectId;
  templateName: string;
  cardColorHex: string;
  accentColorHex: string;
  qrTokenId: string;
  qrTokenHash: string;
  qrSignature: string;
  status: (typeof MOI_CARD_STATUSES)[number];
  issuedAt?: Date;
  issuedBy?: Types.ObjectId;
  activatedAt?: Date;
  deactivatedAt?: Date;
  deactivationReason?: string;
  lostReportedAt?: Date;
  replacesCardId?: Types.ObjectId;
  replacedByCardId?: Types.ObjectId;
  scanCount: number;
  lastScannedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const moiCardSchema = new Schema<IMoiCard>(
  {
    cardId: { type: String, required: true, unique: true, trim: true, index: true },
    serialNumber: { type: String, required: true, unique: true, trim: true, index: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'MoiCardBatch', required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    assignedGuestId: { type: Schema.Types.ObjectId, ref: 'Guest' },
    templateName: { type: String, required: true, trim: true },
    cardColorHex: { type: String, required: true, trim: true },
    accentColorHex: { type: String, default: '#ffffff', trim: true },
    qrTokenId: { type: String, required: true, unique: true, trim: true, index: true },
    qrTokenHash: { type: String, required: true, unique: true, select: false },
    qrSignature: { type: String, required: true, select: false },
    status: { type: String, enum: MOI_CARD_STATUSES, default: 'generated', index: true },
    issuedAt: { type: Date },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    activatedAt: { type: Date },
    deactivatedAt: { type: Date },
    deactivationReason: { type: String, trim: true },
    lostReportedAt: { type: Date },
    replacesCardId: { type: Schema.Types.ObjectId, ref: 'MoiCard' },
    replacedByCardId: { type: Schema.Types.ObjectId, ref: 'MoiCard' },
    scanCount: { type: Number, default: 0, min: 0 },
    lastScannedAt: { type: Date },
  },
  { collection: 'moi_cards', timestamps: true }
);

moiCardSchema.index({ weddingId: 1, familySide: 1, status: 1 });

export const MoiCard = mongoose.model<IMoiCard>('MoiCard', moiCardSchema);
