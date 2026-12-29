import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface ICollectionAssignment extends Document {
  assignmentCode: string;
  executiveId: Types.ObjectId;
  weddingId: Types.ObjectId;
  familySideAccess: FamilySide | 'both';
  permissions: {
    canScanQr: boolean;
    canRecordCash: boolean;
    canIssueCards: boolean;
  };
  counterLabel?: string;
  shiftDate: Date;
  status: 'assigned' | 'active' | 'completed' | 'revoked';
  cashSubmittedAmount: number;
  acknowledgementStatus: 'pending' | 'acknowledged' | 'discrepancy';
  acknowledgedBy?: Types.ObjectId;
  acknowledgedAt?: Date;
  acknowledgementRemarks?: string;
  assignedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const collectionAssignmentSchema = new Schema<ICollectionAssignment>(
  {
    assignmentCode: { type: String, required: true, unique: true, trim: true, index: true },
    executiveId: { type: Schema.Types.ObjectId, ref: 'CollectionExecutive', required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySideAccess: { type: String, enum: [...FAMILY_SIDES, 'both'], required: true, index: true },
    permissions: {
      canScanQr: { type: Boolean, default: true },
      canRecordCash: { type: Boolean, default: true },
      canIssueCards: { type: Boolean, default: false },
    },
    counterLabel: { type: String, trim: true },
    shiftDate: { type: Date, required: true, index: true },
    status: { type: String, enum: ['assigned', 'active', 'completed', 'revoked'], default: 'assigned', index: true },
    cashSubmittedAmount: { type: Number, default: 0, min: 0 },
    acknowledgementStatus: {
      type: String,
      enum: ['pending', 'acknowledged', 'discrepancy'],
      default: 'pending',
      index: true,
    },
    acknowledgedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    acknowledgedAt: { type: Date },
    acknowledgementRemarks: { type: String, trim: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'collection_assignments', timestamps: true }
);

// Enforce single active Moi Collector per participating family event
collectionAssignmentSchema.index(
  { weddingId: 1, familySideAccess: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['assigned', 'active'] } },
    name: 'uniq_active_collector_per_family_event',
  }
);

export const CollectionAssignment = mongoose.model<ICollectionAssignment>(
  'CollectionAssignment',
  collectionAssignmentSchema
);
