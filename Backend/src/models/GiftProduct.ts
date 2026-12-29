import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IGiftProduct extends Document {
  sku: string;
  name: string;
  description?: string;
  categoryId: Types.ObjectId;
  vendorId: Types.ObjectId;
  price: number;
  currency: string;
  allowPartialSponsorship: boolean;
  minPartialAmount: number;
  stockQuantity: number;
  isAvailable: boolean;
  imageUrl?: string;
  specifications?: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

const giftProductSchema = new Schema<IGiftProduct>(
  {
    sku: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'GiftCategory', required: true, index: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
    price: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true },
    allowPartialSponsorship: { type: Boolean, default: true },
    minPartialAmount: { type: Number, default: 500, min: 1 },
    stockQuantity: { type: Number, default: 1, min: 0 },
    isAvailable: { type: Boolean, default: true, index: true },
    imageUrl: { type: String, trim: true },
    specifications: { type: Map, of: String },
  },
  { collection: 'gift_products', timestamps: true }
);

export const GiftProduct = mongoose.model<IGiftProduct>('GiftProduct', giftProductSchema);
