import mongoose, { Schema, Document, Types } from 'mongoose';
import { CONTRIBUTION_TYPES, FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IContributor extends Document {
  contributorCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  userId?: Types.ObjectId;
  fullName: string;
  phone?: string;
  email?: string;
  familyGroupName?: string;
  city?: string;
  contributionTypes: (typeof CONTRIBUTION_TYPES)[number][];
  totalContributedAmount: number;
  contributionCount: number;
  lastContributedAt?: Date;
  legacyGuestId?: Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contributorSchema = new Schema<IContributor>(
  {
    contributorCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true },
    familyGroupName: { type: String, trim: true },
    city: { type: String, trim: true },
    contributionTypes: [{ type: String, enum: CONTRIBUTION_TYPES }],
    totalContributedAmount: { type: Number, default: 0, min: 0 },
    contributionCount: { type: Number, default: 0, min: 0 },
    lastContributedAt: { type: Date },
    legacyGuestId: { type: Schema.Types.ObjectId, ref: 'Guest', index: true },
    notes: { type: String, trim: true },
  },
  { collection: 'contributors', timestamps: true }
);

contributorSchema.index({ weddingId: 1, familySide: 1, phone: 1 });
contributorSchema.index({ fullName: 'text', phone: 'text', familyGroupName: 'text', city: 'text' });

export const Contributor = mongoose.model<IContributor>('Contributor', contributorSchema);
