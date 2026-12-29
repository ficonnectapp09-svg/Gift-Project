import mongoose from 'mongoose';
import { createFamilySchema, IFamilyAccount } from './_familyBase.js';

const hostFamilySchema = createFamilySchema('host', 'host_families');
hostFamilySchema.index({ email: 1 }, { unique: true });

export const HostFamily = mongoose.model<IFamilyAccount>('HostFamily', hostFamilySchema);
