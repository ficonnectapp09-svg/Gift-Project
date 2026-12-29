import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { connectLocalOrConfiguredDatabase, disconnectDatabase } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Organizer } from '../models/index.js';

dotenv.config();

export async function ensureDevSeedOrganizer() {
  const email = process.env.SEED_ORGANIZER_EMAIL?.trim().toLowerCase();
  const phone = process.env.SEED_ORGANIZER_PHONE?.trim();
  const password = process.env.SEED_ORGANIZER_PASSWORD;
  const fullName = process.env.SEED_ORGANIZER_NAME?.trim() || 'Demo Event Organizer';
  const referralCode = (process.env.SEED_REFERRAL_CODE?.trim() || 'ORGDEV01').toUpperCase();

  if (!email || !phone || !password) {
    return null;
  }

  const existing = await Organizer.findOne({ $or: [{ email }, { phone }] }).lean();
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const created = await Organizer.create({
    organizerCode: 'ORG-DEV-001',
    fullName,
    companyName: 'Royal Moi Events',
    email,
    phone,
    passwordHash,
    city: 'Chennai',
    district: 'Chennai',
    state: 'Tamil Nadu',
    referralCode,
    approvalStatus: 'approved',
    kycVerified: true,
    isActive: true,
  });

  logger.info('Seeded approved dev organizer', {
    email: created.email,
    phone: created.phone,
    referralCode: created.referralCode,
  });
  return created;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  (async () => {
    const env = getEnv();
    await connectLocalOrConfiguredDatabase(env.MONGODB_URI);
    await ensureDevSeedOrganizer();
    await disconnectDatabase();
  })().catch(async (err) => {
    logger.error('Seed failed', { error: err?.message || String(err) });
    await disconnectDatabase();
    process.exit(1);
  });
}
