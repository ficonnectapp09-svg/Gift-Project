import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { connectLocalOrConfiguredDatabase, disconnectDatabase } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  BrideFamily,
  CollectionAssignment,
  CollectionExecutive,
  GroomFamily,
  Guest,
  MoiCard,
  MoiCardBatch,
  Organizer,
  User,
  Wedding,
} from '../models/index.js';
import { createQrTokenBundle } from '../utils/cryptoTokens.js';

dotenv.config();

async function ensureUser(opts: {
  name: string;
  email: string;
  phone: string;
  password: string;
  userType: 'bride_family' | 'groom_family' | 'collection_executive' | 'organizer';
  familySideScope?: 'bride' | 'groom' | null;
}) {
  let user = await User.findOne({ email: opts.email.toLowerCase() });
  const passwordHash = await bcrypt.hash(opts.password, 10);
  if (!user) {
    user = await User.create({
      name: opts.name,
      email: opts.email.toLowerCase(),
      phone: opts.phone,
      passwordHash,
      userType: opts.userType,
      familySideScope: opts.familySideScope,
      status: 'active',
    });
  } else {
    user.passwordHash = passwordHash;
    user.userType = opts.userType;
    user.familySideScope = opts.familySideScope;
    user.status = 'active';
    await user.save();
  }
  return user;
}

async function run() {
  const env = getEnv();
  await connectLocalOrConfiguredDatabase(env.MONGODB_URI);

  let wedding = await Wedding.findOne({ weddingCode: 'WED-DEMO-001' });
  if (!wedding) {
    wedding = await Wedding.create({
      weddingCode: 'WED-DEMO-001',
      brideName: 'Priya Dharshini',
      groomName: 'Karthik Raja',
      weddingDate: new Date(Date.now() + 14 * 86400000),
      weddingTime: '09:30 AM',
      venue: 'Sri Lakshmi Mahal',
      address: '120 Anna Salai, Chennai',
      state: 'Tamil Nadu',
      district: 'Chennai',
      pincode: '600002',
      status: 'upcoming',
    });
  }

  const brideUser = await ensureUser({
    name: 'Lakshmi Sundaram (Bride Family)',
    email: 'bride.family@wedding.com',
    phone: '9876500001',
    password: 'Password@123',
    userType: 'bride_family',
    familySideScope: 'bride',
  });

  let brideFamily = await BrideFamily.findOne({ userId: brideUser._id });
  if (!brideFamily) {
    brideFamily = await BrideFamily.create({
      familyCode: 'BRF-DEMO-01',
      familySide: 'bride',
      userId: brideUser._id,
      familyHeadName: 'Sundaram Pillai',
      contactPersonName: 'Lakshmi Sundaram',
      email: brideUser.email,
      phone: brideUser.phone || '9876500001',
      assignedWeddings: [wedding._id],
      approvalStatus: 'approved',
      accountStatus: 'active',
    });
  }

  const groomUser = await ensureUser({
    name: 'Murugan Nathan (Groom Family)',
    email: 'groom.family@wedding.com',
    phone: '9876500002',
    password: 'Password@123',
    userType: 'groom_family',
    familySideScope: 'groom',
  });

  let groomFamily = await GroomFamily.findOne({ userId: groomUser._id });
  if (!groomFamily) {
    groomFamily = await GroomFamily.create({
      familyCode: 'GRF-DEMO-01',
      familySide: 'groom',
      userId: groomUser._id,
      familyHeadName: 'Nathan Chettiar',
      contactPersonName: 'Murugan Nathan',
      email: groomUser.email,
      phone: groomUser.phone || '9876500002',
      assignedWeddings: [wedding._id],
      approvalStatus: 'approved',
      accountStatus: 'active',
    });
  }

  wedding.brideFamilyId = brideFamily._id;
  wedding.groomFamilyId = groomFamily._id;
  await wedding.save();

  const brideCollectorUser = await ensureUser({
    name: 'Arun Kumar (Bride Collector)',
    email: 'bride.collector@wedding.com',
    phone: '9876500003',
    password: 'Password@123',
    userType: 'collection_executive',
    familySideScope: 'bride',
  });

  let brideExec = await CollectionExecutive.findOne({ userId: brideCollectorUser._id });
  if (!brideExec) {
    brideExec = await CollectionExecutive.create({
      executiveCode: 'CE-BRIDE-01',
      userId: brideCollectorUser._id,
      fullName: brideCollectorUser.name,
      email: brideCollectorUser.email,
      phone: brideCollectorUser.phone || '9876500003',
      status: 'active',
      isVerified: true,
    });
    await CollectionAssignment.create({
      assignmentCode: 'ASG-BRIDE-01',
      executiveId: brideExec._id,
      weddingId: wedding._id,
      familySideAccess: 'bride',
      counterLabel: 'Bride Main Counter',
      shiftDate: new Date(),
      status: 'active',
    });
  }

  const groomCollectorUser = await ensureUser({
    name: 'Suresh Babu (Groom Collector)',
    email: 'groom.collector@wedding.com',
    phone: '9876500004',
    password: 'Password@123',
    userType: 'collection_executive',
    familySideScope: 'groom',
  });

  let groomExec = await CollectionExecutive.findOne({ userId: groomCollectorUser._id });
  if (!groomExec) {
    groomExec = await CollectionExecutive.create({
      executiveCode: 'CE-GROOM-01',
      userId: groomCollectorUser._id,
      fullName: groomCollectorUser.name,
      email: groomCollectorUser.email,
      phone: groomCollectorUser.phone || '9876500004',
      status: 'active',
      isVerified: true,
    });
    await CollectionAssignment.create({
      assignmentCode: 'ASG-GROOM-01',
      executiveId: groomExec._id,
      weddingId: wedding._id,
      familySideAccess: 'groom',
      counterLabel: 'Groom Main Counter',
      shiftDate: new Date(),
      status: 'active',
    });
  }

  // Seed one sample guest & Moi card per side if none exist
  const existingGuests = await Guest.countDocuments({ weddingId: wedding._id });
  if (existingGuests === 0) {
    const brideGuest = await Guest.create({
      guestCode: 'GST-BRIDE-001',
      weddingId: wedding._id,
      familySide: 'bride',
      familyId: brideFamily._id,
      fullName: 'Ramesh Venkat',
      phone: '9840011111',
      relationship: 'Uncle',
      city: 'Chennai',
      rsvpStatus: 'accepted',
    });
    const groomGuest = await Guest.create({
      guestCode: 'GST-GROOM-001',
      weddingId: wedding._id,
      familySide: 'groom',
      familyId: groomFamily._id,
      fullName: 'Senthil Kumar',
      phone: '9840022222',
      relationship: 'Friend',
      city: 'Madurai',
      rsvpStatus: 'accepted',
    });

    const bBatch = await MoiCardBatch.create({
      batchCode: 'BCH-BRIDE-01',
      weddingId: wedding._id,
      familySide: 'bride',
      familyId: brideFamily._id,
      quantity: 1,
      serialPrefix: 'BRIDE',
      serialStart: 1,
      serialEnd: 1,
      templateName: 'Digital QR',
      cardColorHex: '#7C1D3A',
      generatedBy: brideUser._id,
    });
    const bCardId = `MC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const bBundle = createQrTokenBundle({
      cardId: bCardId,
      weddingId: String(wedding._id),
      familySide: 'bride',
    });
    await MoiCard.create({
      cardId: bCardId,
      serialNumber: 'BRIDE-001',
      batchId: bBatch._id,
      weddingId: wedding._id,
      familySide: 'bride',
      familyId: brideFamily._id,
      assignedGuestId: brideGuest._id,
      templateName: 'Digital QR',
      cardColorHex: '#7C1D3A',
      qrTokenId: bBundle.qrTokenId,
      qrTokenHash: bBundle.qrTokenHash,
      qrSignature: bBundle.qrSignature,
      status: 'active',
    });

    const gBatch = await MoiCardBatch.create({
      batchCode: 'BCH-GROOM-01',
      weddingId: wedding._id,
      familySide: 'groom',
      familyId: groomFamily._id,
      quantity: 1,
      serialPrefix: 'GROOM',
      serialStart: 1,
      serialEnd: 1,
      templateName: 'Digital QR',
      cardColorHex: '#C59B27',
      generatedBy: groomUser._id,
    });
    const gCardId = `MC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const gBundle = createQrTokenBundle({
      cardId: gCardId,
      weddingId: String(wedding._id),
      familySide: 'groom',
      });
    await MoiCard.create({
      cardId: gCardId,
      serialNumber: 'GROOM-001',
      batchId: gBatch._id,
      weddingId: wedding._id,
      familySide: 'groom',
      familyId: groomFamily._id,
      assignedGuestId: groomGuest._id,
      templateName: 'Digital QR',
      cardColorHex: '#C59B27',
      qrTokenId: gBundle.qrTokenId,
      qrTokenHash: gBundle.qrTokenHash,
      qrSignature: gBundle.qrSignature,
      status: 'active',
    });
  }

  let orgUser = await User.findOne({ email: 'alpha@org.com' });
  const orgHash = await bcrypt.hash('Organizer@123', 10);
  if (!orgUser) {
    orgUser = await User.create({
      name: 'Organizer Alpha',
      email: 'alpha@org.com',
      phone: '9000000001',
      passwordHash: orgHash,
      userType: 'organizer',
      status: 'active',
    });
  } else {
    orgUser.passwordHash = orgHash;
    orgUser.userType = 'organizer';
    orgUser.status = 'active';
    await orgUser.save();
  }

  let orgProfile = await Organizer.findOne({ $or: [{ userId: orgUser._id }, { email: 'alpha@org.com' }] });
  if (!orgProfile) {
    orgProfile = await Organizer.create({
      organizerCode: 'ORG-DEMO-01',
      userId: orgUser._id,
      fullName: 'Organizer Alpha',
      companyName: 'Royal Moi Events',
      email: 'alpha@org.com',
      phone: '9000000001',
      city: 'Chennai',
      district: 'Chennai',
      state: 'Tamil Nadu',
      referralCode: 'ALPHAREF',
      approvalStatus: 'approved',
      kycVerified: true,
      isActive: true,
    });
  } else {
    orgProfile.userId = orgUser._id;
    orgProfile.approvalStatus = 'approved';
    orgProfile.isActive = true;
    await orgProfile.save();
  }

  logger.info('Seeded Family, Collector & Organizer demo accounts successfully.');
  await disconnectDatabase();
}

run().catch(async (err) => {
  logger.error('Family demo seed failed', { error: err instanceof Error ? err.message : String(err) });
  await disconnectDatabase();
  process.exit(1);
});
