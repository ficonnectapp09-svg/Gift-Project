import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISystemSetting extends Document {
  settingKey: string;
  section:
    | 'company'
    | 'branding'
    | 'commission'
    | 'platform_fees'
    | 'payment'
    | 'invitation'
    | 'notification'
    | 'gift_categories'
    | 'travel_categories'
    | 'tax'
    | 'security'
    | 'moi_card_colors';
  value: Record<string, unknown>;
  version: number;
  history: {
    version: number;
    previousValue: Record<string, unknown>;
    newValue: Record<string, unknown>;
    changedBy?: Types.ObjectId;
    changedByName?: string;
    reason?: string;
    changedAt: Date;
  }[];
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const systemSettingSchema = new Schema<ISystemSetting>(
  {
    settingKey: { type: String, required: true, unique: true, trim: true, index: true },
    section: {
      type: String,
      enum: [
        'company',
        'branding',
        'commission',
        'platform_fees',
        'payment',
        'invitation',
        'notification',
        'gift_categories',
        'travel_categories',
        'tax',
        'security',
        'moi_card_colors',
      ],
      required: true,
      index: true,
    },
    value: { type: Schema.Types.Mixed, required: true, default: {} },
    version: { type: Number, default: 1, min: 1 },
    history: [
      {
        version: { type: Number, required: true },
        previousValue: { type: Schema.Types.Mixed },
        newValue: { type: Schema.Types.Mixed },
        changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        changedByName: { type: String },
        reason: { type: String },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { collection: 'system_settings', timestamps: true }
);

export const SystemSetting = mongoose.model<ISystemSetting>('SystemSetting', systemSettingSchema);
