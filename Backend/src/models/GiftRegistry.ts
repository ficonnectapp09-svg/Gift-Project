import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  FAMILY_SIDES,
  FamilySide,
  GIFT_FULFILLMENT_STATUSES,
  GIFT_SPONSORSHIP_TYPES,
} from '../constants/enums.js';

export interface IGiftRegistry extends Document {
  registryCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide;
  familyId?: Types.ObjectId;
  productId: Types.ObjectId;
  vendorId: Types.ObjectId;
  categoryId: Types.ObjectId;
  requestedQuantity: number;
  targetAmount: number;
  confirmedAmount: number;
  sponsorshipType: (typeof GIFT_SPONSORSHIP_TYPES)[number];
  fulfillmentStatus: (typeof GIFT_FULFILLMENT_STATUSES)[number];
  fulfillmentNotes?: string;
  deliveryAddress?: string;
  deliveredAt?: Date;
  priority: 'high' | 'normal' | 'low';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const giftRegistrySchema = new Schema<IGiftRegistry>(
  {
    registryCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: FAMILY_SIDES, required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'GiftProduct', required: true, index: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'GiftCategory', required: true },
    requestedQuantity: { type: Number, default: 1, min: 1 },
    targetAmount: { type: Number, required: true, min: 1 },
    confirmedAmount: { type: Number, default: 0, min: 0 },
    sponsorshipType: { type: String, enum: GIFT_SPONSORSHIP_TYPES, default: 'partial' },
    fulfillmentStatus: { type: String, enum: GIFT_FULFILLMENT_STATUSES, default: 'open', index: true },
    fulfillmentNotes: { type: String, trim: true },
    deliveryAddress: { type: String, trim: true },
    deliveredAt: { type: Date },
    priority: { type: String, enum: ['high', 'normal', 'low'], default: 'normal' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'gift_registry', timestamps: true }
);

export const GiftRegistry = mongoose.model<IGiftRegistry>('GiftRegistry', giftRegistrySchema);
