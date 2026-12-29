import mongoose, { Schema, Document, Types } from 'mongoose';
import { FAMILY_SIDES, FamilySide } from '../constants/enums.js';

export interface IInvitationOrder extends Document {
  orderCode: string;
  invitationId: Types.ObjectId;
  weddingId: Types.ObjectId;
  familySide: FamilySide | 'both';
  vendorId?: Types.ObjectId;
  printQuantity: number;
  paperFinish?: string;
  unitCost: number;
  totalCost: number;
  printStatus: 'queued' | 'printing' | 'printed' | 'quality_checked' | 'ready_for_dispatch' | 'cancelled';
  bulkAddressesCount: number;
  bulkAddressFileUrl?: string;
  courierPartner?: string;
  trackingNumber?: string;
  orderedBy?: Types.ObjectId;
  printedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const invitationOrderSchema = new Schema<IInvitationOrder>(
  {
    orderCode: { type: String, required: true, unique: true, trim: true, index: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, 'both'], default: 'both' },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor' },
    printQuantity: { type: Number, required: true, min: 1 },
    paperFinish: { type: String, trim: true },
    unitCost: { type: Number, default: 0, min: 0 },
    totalCost: { type: Number, default: 0, min: 0 },
    printStatus: {
      type: String,
      enum: ['queued', 'printing', 'printed', 'quality_checked', 'ready_for_dispatch', 'cancelled'],
      default: 'queued',
      index: true,
    },
    bulkAddressesCount: { type: Number, default: 0, min: 0 },
    bulkAddressFileUrl: { type: String, trim: true },
    courierPartner: { type: String, trim: true },
    trackingNumber: { type: String, trim: true },
    orderedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    printedAt: { type: Date },
  },
  { collection: 'invitation_orders', timestamps: true }
);

export const InvitationOrder = mongoose.model<IInvitationOrder>('InvitationOrder', invitationOrderSchema);
