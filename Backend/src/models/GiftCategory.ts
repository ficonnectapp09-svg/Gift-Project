import mongoose, { Schema, Document } from 'mongoose';

export interface IGiftCategory extends Document {
  name: string;
  slug: string;
  description?: string;
  iconName?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const giftCategorySchema = new Schema<IGiftCategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true },
    iconName: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0 },
  },
  { collection: 'gift_categories', timestamps: true }
);

export const GiftCategory = mongoose.model<IGiftCategory>('GiftCategory', giftCategorySchema);
