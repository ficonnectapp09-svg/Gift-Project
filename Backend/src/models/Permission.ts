import mongoose, { Schema, Document } from 'mongoose';

export interface IPermission extends Document {
  key: string;
  module: string;
  action: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const permissionSchema = new Schema<IPermission>(
  {
    key: { type: String, required: true, unique: true, trim: true, index: true },
    module: { type: String, required: true, trim: true, index: true },
    action: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'permissions', timestamps: true }
);

export const Permission = mongoose.model<IPermission>('Permission', permissionSchema);
