import mongoose from 'mongoose';
import { createFamilySchema, IFamilyAccount } from './_familyBase.js';

const brideFamilySchema = createFamilySchema('bride', 'bride_families');
brideFamilySchema.index({ email: 1 }, { unique: true });

export const BrideFamily = mongoose.model<IFamilyAccount>('BrideFamily', brideFamilySchema);
