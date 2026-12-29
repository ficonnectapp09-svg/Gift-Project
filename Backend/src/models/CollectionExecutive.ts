import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICollectionExecutive extends Document {
  executiveCode: string;
  userId?: Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  city?: string;
  district?: string;
  state?: string;
  idProofType?: string;
  idProofNumberMasked?: string;
  status: 'active' | 'inactive' | 'suspended';
  isVerified: boolean;
  totalCashCollected: number;
  totalCashAcknowledged: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const collectionExecutiveSchema = new Schema<ICollectionExecutive>(
  {
    executiveCode: { type: String, required: true, unique: true, trim: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    city: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    idProofType: { type: String, trim: true },
    idProofNumberMasked: { type: String, trim: true },
    status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active', index: true },
    isVerified: { type: Boolean, default: false },
    totalCashCollected: { type: Number, default: 0, min: 0 },
    totalCashAcknowledged: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true },
  },
  { collection: 'collection_executives', timestamps: true }
);

export const CollectionExecutive = mongoose.model<ICollectionExecutive>(
  'CollectionExecutive',
  collectionExecutiveSchema
);
