import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  FAMILY_SIDES,
  FamilySide,
  TRAVEL_BOOKING_STATUSES,
  TRAVEL_PACKAGE_TYPES,
} from '../constants/enums.js';

export interface ITravelGoal extends Document {
  goalCode: string;
  weddingId: Types.ObjectId;
  familySide: FamilySide | 'both';
  familyId?: Types.ObjectId;
  partnerId?: Types.ObjectId;
  packageId?: Types.ObjectId;
  title: string;
  travelType: (typeof TRAVEL_PACKAGE_TYPES)[number];
  destination: string;
  groupSponsorshipName?: string;
  targetAmount: number;
  confirmedEligibleAmount: number;
  preferredStartDate?: Date;
  preferredEndDate?: Date;
  isOpenDate: boolean;
  bookingStatus: (typeof TRAVEL_BOOKING_STATUSES)[number];
  fulfillmentStatus: 'open' | 'partially_funded' | 'fully_funded' | 'booked' | 'completed' | 'cancelled';
  bookingReference?: string;
  bookedAt?: Date;
  confirmedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const travelGoalSchema = new Schema<ITravelGoal>(
  {
    goalCode: { type: String, required: true, unique: true, trim: true, index: true },
    weddingId: { type: Schema.Types.ObjectId, ref: 'Wedding', required: true, index: true },
    familySide: { type: String, enum: [...FAMILY_SIDES, 'both'], default: 'both', index: true },
    familyId: { type: Schema.Types.ObjectId, index: true },
    partnerId: { type: Schema.Types.ObjectId, ref: 'TravelPartner' },
    packageId: { type: Schema.Types.ObjectId, ref: 'TravelPackage' },
    title: { type: String, required: true, trim: true },
    travelType: { type: String, enum: TRAVEL_PACKAGE_TYPES, required: true, index: true },
    destination: { type: String, required: true, trim: true },
    groupSponsorshipName: { type: String, trim: true },
    targetAmount: { type: Number, required: true, min: 1 },
    confirmedEligibleAmount: { type: Number, default: 0, min: 0 },
    preferredStartDate: { type: Date },
    preferredEndDate: { type: Date },
    isOpenDate: { type: Boolean, default: false },
    bookingStatus: { type: String, enum: TRAVEL_BOOKING_STATUSES, default: 'fundraising', index: true },
    fulfillmentStatus: {
      type: String,
      enum: ['open', 'partially_funded', 'fully_funded', 'booked', 'completed', 'cancelled'],
      default: 'open',
      index: true,
    },
    bookingReference: { type: String, trim: true },
    bookedAt: { type: Date },
    confirmedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { collection: 'travel_goals', timestamps: true }
);

export const TravelGoal = mongoose.model<ITravelGoal>('TravelGoal', travelGoalSchema);
