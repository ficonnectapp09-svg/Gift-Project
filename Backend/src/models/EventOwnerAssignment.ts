import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IEventOwnerAssignment extends Document {
  userId: Types.ObjectId;
  weddingId: Types.ObjectId;
  familyId: Types.ObjectId;
  familySide: FamilySide;
  role: 'event_owner' | 'family_rep';
  status: 'pending' | 'active' | 'completed' | 'cancelled' | 'revoked';
  activatedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const eventOwnerAssignmentSchema = new Schema<IEventOwnerAssignment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    role: { type: String, enum: ['event_owner', 'family_rep'], default: 'event_owner' },
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'cancelled', 'revoked'],
      default: 'pending',
      index: true,
    },
    activatedAt: { type: Date },
    completedAt: { type: Date },
  },
  { collection: 'event_owner_assignments', timestamps: true }
);

eventOwnerAssignmentSchema.index({ userId: 1, weddingId: 1, familySide: 1 }, { unique: true });

export const EventOwnerAssignment = mongoose.model<IEventOwnerAssignment>(
  'EventOwnerAssignment',
  eventOwnerAssignmentSchema
);
