import mongoose, { Schema, Document } from 'mongoose';
import { EVENT_STRUCTURES, EventStructure } from '../constants/enums.js';

export interface IEventProfileField {
  key: string;
  label: string;
  fieldType: 'text' | 'date' | 'time' | 'textarea' | 'url' | 'number';
  required: boolean;
  placeholder?: string;
}

export interface IEventType extends Document {
  code: string;
  name: string;
  category: string;
  structure: EventStructure;
  familyRoleLabels: {
    primaryLabel: string;
    secondaryLabel?: string;
  };
  profileFields: IEventProfileField[];
  greetingTemplate: string;
  enabledGiftCategories: string[];
  collectionConfig: {
    allowCashMoi: boolean;
    allowDigitalMoi: boolean;
    allowProductGifts: boolean;
    allowGoldGifts: boolean;
    allowTravelGifts: boolean;
  };
  themePalette: {
    primaryHex: string;
    secondaryHex: string;
    backgroundHex: string;
  };
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const eventTypeSchema = new Schema<IEventType>(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    structure: { type: String, enum: EVENT_STRUCTURES, required: true, default: 'single', index: true },
    familyRoleLabels: {
      primaryLabel: { type: String, required: true, trim: true, default: 'Host Family' },
      secondaryLabel: { type: String, trim: true },
    },
    profileFields: [
      {
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true },
        fieldType: {
          type: String,
          enum: ['text', 'date', 'time', 'textarea', 'url', 'number'],
          default: 'text',
        },
        required: { type: Boolean, default: false },
        placeholder: { type: String, trim: true },
      },
    ],
    greetingTemplate: {
      type: String,
      default: 'Warmly inviting you to celebrate with our family.',
      trim: true,
    },
    enabledGiftCategories: [{ type: String, trim: true }],
    collectionConfig: {
      allowCashMoi: { type: Boolean, default: true },
      allowDigitalMoi: { type: Boolean, default: true },
      allowProductGifts: { type: Boolean, default: true },
      allowGoldGifts: { type: Boolean, default: true },
      allowTravelGifts: { type: Boolean, default: true },
    },
    themePalette: {
      primaryHex: { type: String, default: '#7A1330', trim: true },
      secondaryHex: { type: String, default: '#C89B3C', trim: true },
      backgroundHex: { type: String, default: '#FAF5EE', trim: true },
    },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { collection: 'event_types', timestamps: true }
);

export const EventType = mongoose.model<IEventType>('EventType', eventTypeSchema);
