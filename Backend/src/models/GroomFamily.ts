import mongoose from 'mongoose';
import { createFamilySchema, IFamilyAccount } from './_familyBase.js';

const groomFamilySchema = createFamilySchema('groom', 'groom_families');
groomFamilySchema.index({ email: 1 }, { unique: true });

export const GroomFamily = mongoose.model<IFamilyAccount>('GroomFamily', groomFamilySchema);
