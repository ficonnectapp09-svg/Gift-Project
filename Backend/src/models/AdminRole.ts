import mongoose, { Schema, Document } from 'mongoose';

export interface IAdminRole extends Document {
  name: string;
  slug: string;
  description: string;
  permissions: string[];
  isSystemRole: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const adminRoleSchema = new Schema<IAdminRole>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    description: { type: String, default: '', trim: true },
    permissions: [{ type: String, trim: true }],
    isSystemRole: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'admin_roles', timestamps: true }
);

export const AdminRole = mongoose.model<IAdminRole>('AdminRole', adminRoleSchema);
