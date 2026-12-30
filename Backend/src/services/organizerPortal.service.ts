import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import { Request } from 'express';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import {
  AuditLog,
  BrideFamily,
  CollectionAssignment,
  Contributor,
  EventOwnerAssignment,
  EventType,
  GiftContribution,
  GoldGift,
  GroomFamily,
  Guest,
  HostFamily,
  Invitation,
  InvitationRecipient,
  MoiTransaction,
  Notification,
  Organizer,
  OrganizerCommission,
  OrganizerReferral,
  SettlementRecord,
  SettlementRequest,
  SupportTicket,
  SystemSetting,
  TravelContribution,
  User,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { recordAuditLog } from './audit.service.js';
import { calculatePlatformFee } from './finance.helper.js';
import { normalizeIndianPhone } from '../validators/common.validator.js';

interface RefreshTokenPayload {
  sub: string;
  tokenVersion: number;
  type: 'refresh';
}

function buildTokens(user: { _id: unknown; email: string; tokenVersion: number }) {
  const env = getEnv();
  const accessToken = jwt.sign(
    { sub: String(user._id), email: user.email, tokenVersion: user.tokenVersion, type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
  const refreshToken = jwt.sign(
    { sub: String(user._id), tokenVersion: user.tokenVersion, type: 'refresh' },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
  return { accessToken, refreshToken };
}

export async function loginOrganizer(identifier: string, password: string, req: Request) {
  const normalized = identifier.trim();
  const isEmail = normalized.includes('@');
  const user = await User.findOne(
    isEmail ? { email: normalized.toLowerCase() } : { phone: normalized }
  ).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    await recordAuditLog({
      req,
      userEmail: normalized.toLowerCase(),
      role: 'anonymous',
      action: 'ORGANIZER_LOGIN_FAILED',
      module: 'organizer_auth',
      reason: 'Invalid credentials',
    });
    throw new AppError(401, 'Invalid email/mobile or password', 'AUTH_INVALID_CREDENTIALS');
  }

  if (user.status !== 'active') {
    throw new AppError(403, `Account is ${user.status}. Contact Super Admin.`, 'AUTH_ACCOUNT_DISABLED');
  }

  if (user.userType !== 'organizer') {
    throw new AppError(403, 'Access denied. Event Organizer portal requires an organizer account.', 'AUTH_PORTAL_DENIED');
  }

  const organizer = await Organizer.findOne({
    $or: [{ userId: user._id }, { email: user.email }],
  }).lean();
  if (!organizer) {
    throw new AppError(403, 'Organizer profile not found for this account.', 'ORGANIZER_PROFILE_MISSING');
  }
  if (!organizer.isActive) {
    throw new AppError(403, 'Your organizer account is inactive.', 'ORGANIZER_INACTIVE');
  }
  if (organizer.approvalStatus !== 'approved') {
    throw new AppError(
      403,
      `Your organizer account is ${organizer.approvalStatus}. Only approved organizers can log in.`,
      'ORGANIZER_NOT_APPROVED'
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = buildTokens(user);

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: 'organizer',
    action: 'ORGANIZER_LOGIN_SUCCESS',
    module: 'organizer_auth',
    recordId: String(organizer._id),
  });

  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      avatarUrl: organizer.profilePhotoUrl || user.avatarUrl,
      lastLoginAt: user.lastLoginAt,
    },
    organizer: {
      id: String(organizer._id),
      organizerCode: organizer.organizerCode,
      fullName: organizer.fullName,
      companyName: organizer.companyName,
      referralCode: organizer.referralCode,
      approvalStatus: organizer.approvalStatus,
      kycVerified: organizer.kycVerified,
      isActive: organizer.isActive,
    },
  };
}

export async function loginDemoOrganizer(req: Request) {
  const env = getEnv();
  if (!env.DEMO_LOGIN_ENABLED) {
    throw new AppError(403, 'Demo login is disabled in this environment.', 'DEMO_LOGIN_DISABLED');
  }

  const demoEmail = 'organizer.demo@giftproject.local';
  const demoPhone = '9000000002';

  let user = await User.findOne({ email: demoEmail });
  if (!user) {
    const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    user = await User.create({
      name: 'Demo Event Organizer',
      email: demoEmail,
      phone: demoPhone,
      passwordHash,
      userType: 'organizer',
      status: 'active',
      isDemo: true,
    });
  } else {
    let changed = false;
    if (user.userType !== 'organizer') {
      user.userType = 'organizer';
      changed = true;
    }
    if (user.status !== 'active') {
      user.status = 'active';
      changed = true;
    }
    if (!user.isDemo) {
      user.isDemo = true;
      changed = true;
    }
    if (changed) await user.save();
  }

  let organizer = await Organizer.findOne({ $or: [{ userId: user._id }, { email: demoEmail }] });
  if (!organizer) {
    organizer = await Organizer.create({
      organizerCode: 'ORG-DEMO-01',
      userId: user._id,
      fullName: 'Demo Event Organizer',
      companyName: 'Gift Project Demo Events',
      email: demoEmail,
      phone: demoPhone,
      city: 'Chennai',
      state: 'Tamil Nadu',
      referralCode: 'ORG-DEMO',
      approvalStatus: 'approved',
      approvedAt: new Date(),
      kycVerified: true,
      isActive: true,
    });
  } else if (organizer.approvalStatus !== 'approved' || !organizer.isActive) {
    organizer.approvalStatus = 'approved';
    organizer.isActive = true;
    organizer.userId = user._id;
    await organizer.save();
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = buildTokens(user);

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: 'organizer',
    action: 'ORGANIZER_DEMO_LOGIN',
    module: 'organizer_auth',
    recordId: String(organizer._id),
  });

  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      isDemo: true,
      avatarUrl: organizer.profilePhotoUrl || user.avatarUrl,
      lastLoginAt: user.lastLoginAt,
    },
    organizer: {
      id: String(organizer._id),
      organizerCode: organizer.organizerCode,
      fullName: organizer.fullName,
      companyName: organizer.companyName,
      referralCode: organizer.referralCode,
      approvalStatus: organizer.approvalStatus,
      kycVerified: organizer.kycVerified,
      isActive: organizer.isActive,
    },
  };
}

export async function registerOrganizer(
  input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName?: string;
    city?: string;
    state?: string;
  },
  req: Request
) {
  const email = input.email.trim().toLowerCase();
  const phone = normalizeIndianPhone(input.phone);
  if (!phone) {
    throw new AppError(400, 'Please enter a valid 10-digit mobile number.', 'INVALID_PHONE');
  }

  const [existingUser, existingOrg] = await Promise.all([
    User.findOne({ $or: [{ email }, { phone }] }).lean(),
    Organizer.findOne({ $or: [{ email }, { phone }] }).lean(),
  ]);
  if (existingUser || existingOrg) {
    throw new AppError(409, 'An account with this email or mobile number already exists.', 'DUPLICATE_ACCOUNT');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.fullName.trim(),
    email,
    phone,
    passwordHash,
    userType: 'organizer',
    status: 'active',
  });

  const organizer = await Organizer.create({
    organizerCode: generateCode('ORG'),
    userId: user._id,
    fullName: input.fullName.trim(),
    companyName: input.companyName?.trim() || undefined,
    email,
    phone,
    city: input.city?.trim() || undefined,
    state: input.state?.trim() || undefined,
    referralCode: generateCode('ORGREF'),
    approvalStatus: 'pending',
    kycVerified: false,
    isActive: true,
  });

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: email,
    role: 'organizer',
    action: 'ORGANIZER_REGISTERED',
    module: 'organizer_auth',
    recordId: String(organizer._id),
  });

  return {
    organizerCode: organizer.organizerCode,
    referralCode: organizer.referralCode,
    approvalStatus: organizer.approvalStatus,
    message:
      'Registration submitted successfully. Your Event Organizer account is pending Super Admin approval before you can sign in.',
  };
}

export async function refreshOrganizerTokens(refreshToken: string) {
  let payload: RefreshTokenPayload;
  try {
    payload = jwt.verify(refreshToken, getEnv().JWT_REFRESH_SECRET) as RefreshTokenPayload;
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token', 'AUTH_INVALID_REFRESH');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new AppError(401, 'Invalid refresh token payload', 'AUTH_INVALID_REFRESH');
  }

  const user = await User.findById(payload.sub).lean();
  if (!user || user.status !== 'active' || user.userType !== 'organizer' || user.tokenVersion !== payload.tokenVersion) {
    throw new AppError(401, 'Refresh session no longer valid', 'AUTH_SESSION_REVOKED');
  }

  const organizer = await Organizer.findOne({
    $or: [{ userId: user._id }, { email: user.email }],
  }).lean();
  if (!organizer || !organizer.isActive || organizer.approvalStatus !== 'approved') {
    throw new AppError(403, 'Organizer account is not active or approved', 'ORGANIZER_NOT_APPROVED');
  }

  const tokens = buildTokens(user);
  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      avatarUrl: organizer.profilePhotoUrl || user.avatarUrl,
    },
    organizer: {
      id: String(organizer._id),
      organizerCode: organizer.organizerCode,
      fullName: organizer.fullName,
      companyName: organizer.companyName,
      referralCode: organizer.referralCode,
      approvalStatus: organizer.approvalStatus,
      kycVerified: organizer.kycVerified,
      isActive: organizer.isActive,
    },
  };
}

export async function logoutOrganizer(userId: string, req: Request, revokeAllDevices = false) {
  if (revokeAllDevices) {
    await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
  }
  await recordAuditLog({
    req,
    userId,
    role: 'organizer',
    action: revokeAllDevices ? 'ORGANIZER_LOGOUT_ALL' : 'ORGANIZER_LOGOUT',
    module: 'organizer_auth',
  });
}

export async function requestPasswordReset(email: string, req: Request) {
  const normalized = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalized, userType: 'organizer', status: 'active' });
  if (!user) {
    return { message: 'If an organizer account exists with that email, a password reset link has been generated.' };
  }
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: 'organizer',
    action: 'ORGANIZER_PASSWORD_RESET_REQUESTED',
    module: 'organizer_auth',
  });

  return {
    message: 'If an organizer account exists with that email, a password reset link has been generated.',
    ...(getEnv().NODE_ENV !== 'production' ? { resetToken: rawToken } : {}),
  };
}

export async function resetPasswordWithToken(token: string, newPassword: string, req: Request) {
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
    userType: 'organizer',
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new AppError(400, 'Invalid or expired password reset token', 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  user.tokenVersion += 1;
  await user.save();

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: 'organizer',
    action: 'ORGANIZER_PASSWORD_RESET_COMPLETED',
    module: 'organizer_auth',
  });
}

export async function changeOrganizerPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  req: Request
) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new AppError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.tokenVersion += 1;
  await user.save();

  await recordAuditLog({
    req,
    userId,
    userEmail: user.email,
    role: 'organizer',
    action: 'ORGANIZER_PASSWORD_CHANGED',
    module: 'organizer_auth',
  });
}

export async function getOrganizerDashboard(organizerId: string, userId: string, query: Record<string, unknown>) {
  const orgObjectId = new mongoose.Types.ObjectId(organizerId);

  const dateFilter: Record<string, unknown> = {};
  if (query.startDate || query.endDate) {
    const range: Record<string, Date> = {};
    if (query.startDate) range.$gte = new Date(String(query.startDate));
    if (query.endDate) range.$lte = new Date(String(query.endDate));
    dateFilter.createdAt = range;
  }

  const refFilter: Record<string, unknown> = { organizerId: orgObjectId, ...dateFilter };
  if (query.referralStatus && query.referralStatus !== 'all') {
    refFilter.status = String(query.referralStatus);
  }

  const weddingFilter: Record<string, unknown> = { organizerId: orgObjectId, isArchived: false, ...dateFilter };
  if (query.weddingStatus && query.weddingStatus !== 'all') {
    weddingFilter.status = String(query.weddingStatus);
  }

  const commFilter: Record<string, unknown> = { organizerId: orgObjectId, ...dateFilter };
  if (query.commissionStatus && query.commissionStatus !== 'all') {
    commFilter.eligibilityStatus = String(query.commissionStatus);
  }

  const [
    referrals,
    weddings,
    commissions,
    settlementRequests,
    settlementRecords,
    notifications,
  ] = await Promise.all([
    OrganizerReferral.find(refFilter).populate('weddingId', 'weddingCode brideName groomName status weddingDate').sort({ createdAt: -1 }).lean(),
    Wedding.find(weddingFilter).select('weddingCode brideName groomName weddingDate status district state createdAt brideFamilyId groomFamilyId').sort({ createdAt: -1 }).lean(),
    OrganizerCommission.find(commFilter).populate('weddingId', 'weddingCode brideName groomName').sort({ createdAt: -1 }).lean(),
    SettlementRequest.find({ beneficiaryType: 'organizer', beneficiaryId: orgObjectId }).sort({ createdAt: -1 }).lean(),
    SettlementRecord.find({ beneficiaryType: 'organizer', beneficiaryId: orgObjectId }).sort({ createdAt: -1 }).lean(),
    Notification.find({ recipientUserId: userId }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const totalReferrals = referrals.length;
  const pendingReferrals = referrals.filter((r) => ['clicked', 'registered', 'wedding_created'].includes(r.status)).length;
  const approvedReferrals = referrals.filter((r) => ['wedding_approved', 'qualified'].includes(r.status)).length;
  const rejectedReferrals = referrals.filter((r) => r.status === 'rejected').length;

  const familyIds = new Set<string>();
  for (const w of weddings) {
    if (w.brideFamilyId) familyIds.add(String(w.brideFamilyId));
    if (w.groomFamilyId) familyIds.add(String(w.groomFamilyId));
  }
  const totalFamiliesOnboarded = familyIds.size;

  const totalWeddingsReferred = weddings.length;
  const activeWeddings = weddings.filter((w) => ['approved', 'upcoming', 'ongoing'].includes(w.status)).length;
  const completedWeddings = weddings.filter((w) => w.status === 'completed').length;

  let eligibleCommission = 0;
  let pendingCommission = 0;
  let approvedCommission = 0;
  let paidCommission = 0;

  for (const c of commissions) {
    if (c.eligibilityStatus === 'eligible' || c.eligibilityStatus === 'approved') {
      eligibleCommission += c.calculatedAmount;
    }
    if (c.eligibilityStatus === 'pending') {
      pendingCommission += c.calculatedAmount;
    }
    if (c.eligibilityStatus === 'approved' && c.settlementStatus !== 'settled') {
      approvedCommission += c.calculatedAmount;
    }
    if (c.settlementStatus === 'settled') {
      paidCommission += c.calculatedAmount;
    }
  }

  const pendingSettlements = settlementRequests
    .filter((s) => ['pending', 'under_review', 'approved'].includes(s.status))
    .reduce((acc, s) => acc + s.netPayableAmount, 0);

  // Build monthly time-series (real DB records grouped by YYYY-MM)
  const monthKey = (d: Date) => {
    const dt = new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  };

  const monthlyMap = new Map<string, { month: string; referrals: number; qualified: number; weddings: number; commission: number; settled: number }>();
  const ensureMonth = (m: string) => {
    if (!monthlyMap.has(m)) {
      monthlyMap.set(m, { month: m, referrals: 0, qualified: 0, weddings: 0, commission: 0, settled: 0 });
    }
    return monthlyMap.get(m)!;
  };

  for (const r of referrals) {
    const entry = ensureMonth(monthKey(r.createdAt));
    entry.referrals += 1;
    if (['wedding_approved', 'qualified'].includes(r.status)) entry.qualified += 1;
  }
  for (const w of weddings) {
    ensureMonth(monthKey(w.createdAt)).weddings += 1;
  }
  for (const c of commissions) {
    ensureMonth(monthKey(c.createdAt)).commission += c.calculatedAmount;
  }
  for (const s of settlementRecords) {
    if (s.payoutExecutionStatus === 'bank_payout_confirmed') {
      ensureMonth(monthKey(s.createdAt)).settled += s.netPayoutAmount;
    }
  }

  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  const onboardingStatusBreakdown = [
    { stage: 'Submitted', count: referrals.filter((r) => r.status === 'clicked' || r.status === 'registered').length },
    { stage: 'Wedding Created', count: referrals.filter((r) => r.status === 'wedding_created').length },
    { stage: 'Approved', count: referrals.filter((r) => r.status === 'wedding_approved').length },
    { stage: 'Qualified', count: referrals.filter((r) => r.status === 'qualified').length },
    { stage: 'Rejected', count: referrals.filter((r) => r.status === 'rejected').length },
  ];

  const conversionRate = totalReferrals > 0 ? Math.round((approvedReferrals / totalReferrals) * 1000) / 10 : 0;

  return {
    kpis: {
      totalReferrals,
      pendingReferrals,
      approvedReferrals,
      rejectedReferrals,
      totalFamiliesOnboarded,
      totalWeddingsReferred,
      activeWeddings,
      completedWeddings,
      eligibleCommission: Math.round(eligibleCommission * 100) / 100,
      pendingCommission: Math.round(pendingCommission * 100) / 100,
      approvedCommission: Math.round(approvedCommission * 100) / 100,
      paidCommission: Math.round(paidCommission * 100) / 100,
      pendingSettlements: Math.round(pendingSettlements * 100) / 100,
      conversionRate,
    },
    charts: {
      monthlySeries,
      onboardingStatusBreakdown,
    },
    recentActivity: {
      latestReferrals: referrals.slice(0, 5),
      latestWeddings: weddings.slice(0, 5),
      latestCommissions: commissions.slice(0, 5),
      latestSettlements: settlementRequests.slice(0, 5),
      notifications,
    },
  };
}

export async function getOrganizerProfile(organizerId: string, userId: string) {
  const [organizer, user, recentActivity] = await Promise.all([
    Organizer.findById(organizerId).populate('commissionRuleId', 'ruleCode name calculationType percentageRate fixedAmount').lean(),
    User.findById(userId).select('name email phone lastLoginAt avatarUrl preferences createdAt').lean(),
    AuditLog.find({ userId }).sort({ createdAt: -1 }).limit(15).lean(),
  ]);
  if (!organizer) throw new AppError(404, 'Organizer profile not found', 'NOT_FOUND');
  return { organizer, user, recentActivity };
}

export async function updateOrganizerProfile(
  organizerId: string,
  userId: string,
  data: Record<string, unknown>,
  req: Request
) {
  const organizer = await Organizer.findById(organizerId);
  if (!organizer) throw new AppError(404, 'Organizer not found', 'NOT_FOUND');

  // Whitelist strictly permitted fields (never allow changing approvalStatus, referralCode, commissionRuleId, kycVerified, isActive)
  const allowedFields = ['fullName', 'companyName', 'phone', 'city', 'district', 'state', 'address', 'pincode'] as const;
  const previous: Record<string, unknown> = {};
  const updates: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      previous[field] = organizer[field];
      (organizer as unknown as Record<string, unknown>)[field] = String(data[field]).trim();
      updates[field] = (organizer as unknown as Record<string, unknown>)[field];
    }
  }

  if (data.bankDetails && typeof data.bankDetails === 'object') {
    const b = data.bankDetails as Record<string, unknown>;
    organizer.bankDetails = {
      accountHolderName: b.accountHolderName ? String(b.accountHolderName).trim() : organizer.bankDetails?.accountHolderName,
      bankName: b.bankName ? String(b.bankName).trim() : organizer.bankDetails?.bankName,
      accountNumberMasked: b.accountNumberMasked ? String(b.accountNumberMasked).trim() : organizer.bankDetails?.accountNumberMasked,
      ifscCode: b.ifscCode ? String(b.ifscCode).trim().toUpperCase() : organizer.bankDetails?.ifscCode,
      upiId: b.upiId ? String(b.upiId).trim() : organizer.bankDetails?.upiId,
    };
    updates.bankDetails = organizer.bankDetails;
  }

  await organizer.save();

  if (data.fullName || data.phone) {
    await User.findByIdAndUpdate(userId, {
      ...(data.fullName ? { name: String(data.fullName).trim() } : {}),
      ...(data.phone ? { phone: String(data.phone).trim() } : {}),
    });
  }

  await recordAuditLog({
    req,
    userId,
    role: 'organizer',
    action: 'ORGANIZER_PROFILE_UPDATED',
    module: 'organizer_profile',
    recordId: organizerId,
    previousValues: previous,
    newValues: updates,
  });

  return organizer;
}

export async function updateOrganizerPhoto(organizerId: string, userId: string, photoUrl: string, req: Request) {
  const organizer = await Organizer.findByIdAndUpdate(
    organizerId,
    { profilePhotoUrl: photoUrl },
    { new: true }
  );
  await User.findByIdAndUpdate(userId, { avatarUrl: photoUrl });
  await recordAuditLog({
    req,
    userId,
    role: 'organizer',
    action: 'ORGANIZER_PHOTO_UPDATED',
    module: 'organizer_profile',
    recordId: organizerId,
  });
  return organizer;
}

export async function getReferralCodeOverview(organizerId: string, origin?: string) {
  const organizer = await Organizer.findById(organizerId).lean();
  if (!organizer) throw new AppError(404, 'Organizer not found', 'NOT_FOUND');

  const baseUrl = origin || getEnv().CLIENT_ORIGIN.split(',')[0].trim();
  const referralLink = `${baseUrl}/register?ref=${encodeURIComponent(organizer.referralCode)}`;
  const qrCodeDataUrl = await QRCode.toDataURL(referralLink, { width: 260, margin: 2 });

  const [referrals, totalCount, qualifiedCount, pendingCount] = await Promise.all([
    OrganizerReferral.find({ organizerId })
      .populate('weddingId', 'weddingCode brideName groomName status weddingDate')
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
    OrganizerReferral.countDocuments({ organizerId }),
    OrganizerReferral.countDocuments({ organizerId, status: { $in: ['wedding_approved', 'qualified'] } }),
    OrganizerReferral.countDocuments({ organizerId, status: { $in: ['clicked', 'registered', 'wedding_created'] } }),
  ]);

  return {
    referralCode: organizer.referralCode,
    organizerCode: organizer.organizerCode,
    referralLink,
    qrCodeDataUrl,
    stats: {
      totalCount,
      qualifiedCount,
      pendingCount,
    },
    recentRegistrations: referrals,
  };
}

export async function listOrganizerReferrals(organizerId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { organizerId };
  if (query.status && query.status !== 'all') {
    filter.status = String(query.status);
  }
  if (query.familySide && query.familySide !== 'all') {
    filter.familySide = String(query.familySide);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ referredContactName: rx }, { referredEmail: rx }, { referredPhone: rx }, { referralCode: rx }];
  }
  if (query.startDate || query.endDate) {
    const range: Record<string, Date> = {};
    if (query.startDate) range.$gte = new Date(String(query.startDate));
    if (query.endDate) range.$lte = new Date(String(query.endDate));
    filter.createdAt = range;
  }

  return paginateQuery(
    OrganizerReferral,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'updatedAt', 'status', 'referredContactName'],
    },
    [{ path: 'weddingId', select: 'weddingCode brideName groomName weddingDate status district state' }]
  );
}

export async function validateReferralCode(code: string) {
  const normalized = code.trim().toUpperCase();
  const organizer = await Organizer.findOne({
    referralCode: normalized,
    approvalStatus: 'approved',
    isActive: true,
  })
    .select('organizerCode fullName companyName referralCode')
    .lean();

  if (!organizer) {
    throw new AppError(404, 'Referral code is invalid or inactive', 'INVALID_REFERRAL_CODE');
  }

  return {
    valid: true,
    referralCode: organizer.referralCode,
    organizerCode: organizer.organizerCode,
    organizerName: organizer.fullName,
    companyName: organizer.companyName,
  };
}

export async function createOrganizerReferral(
  organizerId: string,
  referralCode: string,
  data: {
    referredContactName: string;
    referredPhone: string;
    referredEmail?: string;
    familySide?: 'bride' | 'groom';
    notes?: string;
  },
  req: Request
) {
  const phone = data.referredPhone.trim();
  const email = data.referredEmail?.trim().toLowerCase();

  const duplicateFilter: Record<string, unknown>[] = [{ referredPhone: phone }];
  if (email) duplicateFilter.push({ referredEmail: email });

  const existing = await OrganizerReferral.findOne({
    $or: duplicateFilter,
    status: { $ne: 'rejected' },
  }).lean();

  if (existing) {
    throw new AppError(
      409,
      'A referral for this family contact already exists on the platform.',
      'DUPLICATE_REFERRAL'
    );
  }

  const referral = await OrganizerReferral.create({
    organizerId,
    referralCode,
    referredContactName: data.referredContactName.trim(),
    referredPhone: phone,
    referredEmail: email,
    familySide: data.familySide,
    status: 'registered',
    notes: data.notes?.trim(),
  });

  await recordAuditLog({
    req,
    userId: req.user?.id,
    role: 'organizer',
    action: 'ORGANIZER_REFERRAL_SUBMITTED',
    module: 'organizer_referrals',
    recordId: String(referral._id),
    newValues: { referredContactName: referral.referredContactName, familySide: referral.familySide },
  });

  return referral;
}

export async function getOrganizerReferralDetail(organizerId: string, referralId: string) {
  const referral = await OrganizerReferral.findOne({ _id: referralId, organizerId })
    .populate('weddingId', 'weddingCode brideName groomName weddingDate venue district state status approvedAt')
    .lean();
  if (!referral) {
    throw new AppError(404, 'Referral not found', 'NOT_FOUND');
  }
  return referral;
}

export async function addReferralFollowUpNote(organizerId: string, referralId: string, note: string, req: Request) {
  const referral = await OrganizerReferral.findOne({ _id: referralId, organizerId });
  if (!referral) {
    throw new AppError(404, 'Referral not found', 'NOT_FOUND');
  }
  referral.followUpNotes = referral.followUpNotes || [];
  referral.followUpNotes.push({ note: note.trim(), createdAt: new Date() });
  await referral.save();

  await recordAuditLog({
    req,
    userId: req.user?.id,
    role: 'organizer',
    action: 'ORGANIZER_REFERRAL_NOTE_ADDED',
    module: 'organizer_referrals',
    recordId: referralId,
  });

  return referral;
}

export async function listOrganizerWeddings(organizerId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { organizerId, isArchived: false };
  if (query.status && query.status !== 'all') {
    filter.status = String(query.status);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ weddingCode: rx }, { brideName: rx }, { groomName: rx }, { venue: rx }, { district: rx }];
  }

  return paginateQuery(
    Wedding,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'weddingDate'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['weddingDate', 'createdAt', 'status', 'weddingCode'],
    },
    [
      { path: 'brideFamilyId', select: 'familyCode familyHeadName approvalStatus accountStatus' },
      { path: 'groomFamilyId', select: 'familyCode familyHeadName approvalStatus accountStatus' },
    ]
  );
}

export async function getOrganizerWeddingDetail(organizerId: string, weddingId: string) {
  const wedding = await Wedding.findOne({ _id: weddingId, organizerId, isArchived: false })
    .populate('brideFamilyId', 'familyCode familyHeadName contactPersonName approvalStatus accountStatus kycVerified userId')
    .populate('groomFamilyId', 'familyCode familyHeadName contactPersonName approvalStatus accountStatus kycVerified userId')
    .populate('hostFamilyId', 'familyCode familyHeadName contactPersonName approvalStatus accountStatus kycVerified userId')
    .lean();
  if (!wedding) {
    throw new AppError(404, 'Wedding not found or not assigned to your organizer account', 'NOT_FOUND');
  }
  const wid = wedding._id;
  const [
    referral,
    commission,
    collectors,
    invitations,
    recipients,
    guests,
    contributorsCount,
    moiAgg,
    giftAgg,
    goldCount,
    travelAgg,
  ] = await Promise.all([
    OrganizerReferral.findOne({ organizerId, weddingId: wid }).lean(),
    OrganizerCommission.findOne({ organizerId, weddingId: wid }).select('commissionCode calculatedAmount eligibilityStatus settlementStatus createdAt').lean(),
    CollectionAssignment.find({ weddingId: wid, status: { $in: ['assigned', 'active'] } })
      .populate('executiveId', 'fullName phone status')
      .lean(),
    Invitation.find({ weddingId: wid }).lean(),
    InvitationRecipient.find({ weddingId: wid }).lean(),
    Guest.find({ weddingId: wid, isArchived: false }).lean(),
    Contributor.countDocuments({ weddingId: wid }),
    MoiTransaction.aggregate([
      { $match: { weddingId: wid, transactionStatus: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    GiftContribution.aggregate([
      { $match: { weddingId: wid, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    GoldGift.countDocuments({ weddingId: wid }),
    TravelContribution.aggregate([
      { $match: { weddingId: wid, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
  ]);

  return {
    wedding,
    referral,
    commission,
    participatingFamilies: {
      brideFamily: wedding.brideFamilyId || null,
      groomFamily: wedding.groomFamilyId || null,
      hostFamily: wedding.hostFamilyId || null,
      collectors,
    },
    invitationSummary: {
      importedRecipients: recipients.length,
      invitationsPrepared: invitations.length + recipients.filter((r) => r.invitationStatus === 'prepared').length,
      sentOrAccepted: recipients.filter((r) => r.deliveryStatus === 'provider_accepted' || r.deliveryStatus === 'delivered').length,
      views: invitations.reduce((s, i) => s + (i.viewCount || 0), 0) + recipients.filter((r) => Boolean(r.viewedAt)).length,
      acceptedRsvps: guests.filter((g) => g.rsvpStatus === 'accepted').length + recipients.filter((r) => r.rsvpStatus === 'accepted').length,
      maybeRsvps: guests.filter((g) => g.rsvpStatus === 'maybe').length + recipients.filter((r) => r.rsvpStatus === 'maybe').length,
      declinedRsvps: guests.filter((g) => g.rsvpStatus === 'declined').length + recipients.filter((r) => r.rsvpStatus === 'declined').length,
      confirmedContributors: contributorsCount,
    },
    financialOverview: {
      confirmedMoiTotal: moiAgg[0]?.total || 0,
      confirmedMoiCount: moiAgg[0]?.count || 0,
      confirmedGiftTotal: giftAgg[0]?.total || 0,
      goldGiftCount: goldCount,
      confirmedTravelTotal: travelAgg[0]?.total || 0,
    },
  };
}

export async function lookupVerifiedUserByPhoneForOrganizer(phoneRaw: string) {
  const normalized = normalizeIndianPhone(phoneRaw);
  const digits = String(phoneRaw || '').replace(/\D/g, '');
  if (!digits || digits.length < 7) {
    throw new AppError(400, 'Please enter a valid mobile number', 'INVALID_PHONE');
  }
  const suffix = digits.slice(-10);
  const user = await User.findOne({
    status: 'active',
    $or: [{ phone: normalized }, { phone: new RegExp(`${suffix}$`) }],
  })
    .select('_id name email phone giftId phoneVerified')
    .lean();

  if (!user) {
    return { found: false, requiresUserRegistration: true };
  }
  return {
    found: true,
    requiresUserRegistration: false,
    user: {
      _id: String(user._id),
      name: user.name,
      giftId: user.giftId || `GP-${String(user._id).slice(-8).toUpperCase()}`,
      phoneVerified: Boolean(user.phoneVerified),
    },
  };
}

export async function createOrganizerEventWithFamilies(
  organizerId: string,
  payload: Record<string, unknown>,
  req: Request
) {
  const eventTypeCode = String(payload.eventTypeCode || 'wedding').toLowerCase().trim();
  const eventType = await EventType.findOne({ code: eventTypeCode, isActive: true }).lean();
  const structure = eventType?.structure || (eventTypeCode === 'wedding' ? 'dual' : 'single');

  const weddingDate = new Date(String(payload.weddingDate || ''));
  if (Number.isNaN(weddingDate.getTime())) {
    throw new AppError(400, 'Valid event date is required', 'VALIDATION_ERROR');
  }
  const pincode = String(payload.pincode || '').trim();
  if (!/^\d{6}$/.test(pincode)) {
    throw new AppError(400, 'Valid 6-digit pincode is required', 'VALIDATION_ERROR');
  }

  const weddingCode = generateCode('WED');
  let brideFamilyId: mongoose.Types.ObjectId | undefined;
  let groomFamilyId: mongoose.Types.ObjectId | undefined;
  let hostFamilyId: mongoose.Types.ObjectId | undefined;

  if (structure === 'dual') {
    const brideRepPhone = String(payload.bridePhone || '').trim();
    const groomRepPhone = String(payload.groomPhone || '').trim();
    const brideMatch = brideRepPhone ? await lookupVerifiedUserByPhoneForOrganizer(brideRepPhone) : null;
    const groomMatch = groomRepPhone ? await lookupVerifiedUserByPhoneForOrganizer(groomRepPhone) : null;

    const bf = await BrideFamily.create({
      familyCode: generateCode('BRF'),
      familyHeadName: String(payload.brideFamilyHead || payload.brideName || 'Bride Family').trim(),
      contactPersonName: String(payload.brideFamilyHead || payload.brideName || 'Bride Family').trim(),
      phone: brideRepPhone ? normalizeIndianPhone(brideRepPhone) || brideRepPhone : undefined,
      userId: brideMatch?.user?._id ? new mongoose.Types.ObjectId(brideMatch.user._id) : undefined,
      approvalStatus: 'pending',
    });
    const gf = await GroomFamily.create({
      familyCode: generateCode('GRF'),
      familyHeadName: String(payload.groomFamilyHead || payload.groomName || 'Groom Family').trim(),
      contactPersonName: String(payload.groomFamilyHead || payload.groomName || 'Groom Family').trim(),
      phone: groomRepPhone ? normalizeIndianPhone(groomRepPhone) || groomRepPhone : undefined,
      userId: groomMatch?.user?._id ? new mongoose.Types.ObjectId(groomMatch.user._id) : undefined,
      approvalStatus: 'pending',
    });
    brideFamilyId = bf._id;
    groomFamilyId = gf._id;
  } else {
    const hostRepPhone = String(payload.hostPhone || '').trim();
    const hostMatch = hostRepPhone ? await lookupVerifiedUserByPhoneForOrganizer(hostRepPhone) : null;
    const hf = await HostFamily.create({
      familyCode: generateCode('HSF'),
      familyHeadName: String(payload.hostFamilyHead || payload.honoreeName || 'Host Family').trim(),
      contactPersonName: String(payload.hostFamilyHead || payload.honoreeName || 'Host Family').trim(),
      phone: hostRepPhone ? normalizeIndianPhone(hostRepPhone) || hostRepPhone : undefined,
      userId: hostMatch?.user?._id ? new mongoose.Types.ObjectId(hostMatch.user._id) : undefined,
      approvalStatus: 'pending',
    });
    hostFamilyId = hf._id;
  }

  const wedding = await Wedding.create({
    weddingCode,
    eventTypeId: eventType?._id,
    eventTypeCode,
    eventName: String(payload.eventName || eventType?.name || 'Celebration').trim(),
    eventStructure: structure,
    brideName: structure === 'dual' ? String(payload.brideName || '').trim() : '',
    groomName: structure === 'dual' ? String(payload.groomName || '').trim() : '',
    honoreeName: structure === 'single' ? String(payload.honoreeName || '').trim() : undefined,
    weddingDate,
    weddingTime: String(payload.weddingTime || '10:00 AM').trim(),
    venue: String(payload.venue || '').trim(),
    address: String(payload.address || payload.venue || '').trim(),
    district: String(payload.district || '').trim(),
    state: String(payload.state || 'Tamil Nadu').trim(),
    pincode,
    organizerId: new mongoose.Types.ObjectId(organizerId),
    brideFamilyId,
    groomFamilyId,
    hostFamilyId,
    status: 'pending_approval',
  });

  await OrganizerReferral.create({
    referralCode: generateCode('REF'),
    organizerId: new mongoose.Types.ObjectId(organizerId),
    weddingId: wedding._id,
    familyName: String(payload.brideFamilyHead || payload.hostFamilyHead || payload.eventName || 'Event Family').trim(),
    status: 'wedding_created',
    source: 'organizer_direct',
  });

  await recordAuditLog({
    userId: req.user?.id,
    role: req.user?.userType,
    action: 'organizer_direct_event_created',
    module: 'weddings',
    recordId: String(wedding._id),
    req,
  });

  return wedding;
}

export async function getOrganizerReminders(organizerId: string) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 86400000);
  const next14Days = new Date(startOfToday.getTime() + 14 * 86400000);

  const weddings = await Wedding.find({
    organizerId,
    isArchived: false,
    status: { $in: ['pending_approval', 'approved', 'upcoming', 'ongoing'] },
  })
    .populate('brideFamilyId', 'approvalStatus')
    .populate('groomFamilyId', 'approvalStatus')
    .populate('hostFamilyId', 'approvalStatus')
    .sort({ weddingDate: 1 })
    .lean();

  const todaysEvents = weddings.filter((w) => new Date(w.weddingDate) >= startOfToday && new Date(w.weddingDate) < endOfToday);
  const upcoming14Days = weddings.filter((w) => new Date(w.weddingDate) >= endOfToday && new Date(w.weddingDate) <= next14Days);
  const pendingApproval = weddings.filter((w) => w.status === 'pending_approval');

  const invCounts = await Invitation.aggregate([
    { $match: { weddingId: { $in: weddings.map((w) => w._id) } } },
    { $group: { _id: '$weddingId', count: { $sum: 1 } } },
  ]);
  const invMap = new Map(invCounts.map((x) => [String(x._id), x.count]));
  const incompleteInvitations = weddings.filter((w) => (invMap.get(String(w._id)) || 0) === 0);

  return {
    todaysEvents,
    upcoming14Days,
    pendingApproval,
    incompleteInvitations,
  };
}

export async function getOrganizerOnboardingTracker(organizerId: string) {
  const referrals = await OrganizerReferral.find({ organizerId })
    .populate({
      path: 'weddingId',
      select: 'weddingCode brideName groomName weddingDate status approvedAt createdAt brideFamilyId groomFamilyId',
    })
    .sort({ updatedAt: -1 })
    .lean();

  const brideFamIds = new Set<string>();
  const groomFamIds = new Set<string>();
  for (const ref of referrals) {
    const w = ref.weddingId as unknown as { brideFamilyId?: mongoose.Types.ObjectId; groomFamilyId?: mongoose.Types.ObjectId } | null;
    if (w?.brideFamilyId) brideFamIds.add(String(w.brideFamilyId));
    if (w?.groomFamilyId) groomFamIds.add(String(w.groomFamilyId));
  }

  const [brideFamilies, groomFamilies] = await Promise.all([
    brideFamIds.size
      ? BrideFamily.find({ _id: { $in: Array.from(brideFamIds) } })
          .select('approvalStatus kycVerified updatedAt')
          .lean()
      : Promise.resolve([]),
    groomFamIds.size
      ? GroomFamily.find({ _id: { $in: Array.from(groomFamIds) } })
          .select('approvalStatus kycVerified updatedAt')
          .lean()
      : Promise.resolve([]),
  ]);
  const brideMap = new Map(brideFamilies.map((b) => [String(b._id), b]));
  const groomMap = new Map(groomFamilies.map((g) => [String(g._id), g]));

  const items = referrals.map((ref) => {
    const wedding = ref.weddingId as unknown as {
      _id: mongoose.Types.ObjectId;
      weddingCode: string;
      brideName: string;
      groomName: string;
      weddingDate: Date;
      status: string;
      approvedAt?: Date;
      brideFamilyId?: mongoose.Types.ObjectId;
      groomFamilyId?: mongoose.Types.ObjectId;
    } | null;

    const brideFam = wedding?.brideFamilyId ? brideMap.get(String(wedding.brideFamilyId)) || null : null;
    const groomFam = wedding?.groomFamilyId ? groomMap.get(String(wedding.groomFamilyId)) || null : null;

      const familyVerified = Boolean(
        (brideFam && brideFam.approvalStatus === 'approved') || (groomFam && groomFam.approvalStatus === 'approved')
      );
      const familyCreated = Boolean(brideFam || groomFam);
      const weddingCreated = Boolean(wedding);
      const weddingApproved = Boolean(wedding && ['approved', 'upcoming', 'ongoing', 'completed'].includes(wedding.status));
      const completed = ref.status === 'qualified' || Boolean(wedding && wedding.status === 'completed');

      let currentStageIndex = 1;
      if (ref.status === 'rejected' || wedding?.status === 'rejected') {
        currentStageIndex = 0;
      } else if (completed) {
        currentStageIndex = 10;
      } else if (weddingApproved) {
        currentStageIndex = 9;
      } else if (weddingCreated && wedding?.status === 'pending_approval') {
        currentStageIndex = 8;
      } else if (weddingCreated) {
        currentStageIndex = 7;
      } else if (familyVerified) {
        currentStageIndex = 6;
      } else if (familyCreated) {
        currentStageIndex = 4;
      } else if (ref.status === 'registered') {
        currentStageIndex = 2;
      }

      return {
        referralId: ref._id,
        referralCode: ref.referralCode,
        contactName: ref.referredContactName || 'Referred Family',
        familySide: ref.familySide || null,
        status: ref.status,
        rejectionReason: ref.rejectionReason,
        wedding: wedding
          ? {
              id: wedding._id,
              weddingCode: wedding.weddingCode,
              title: `${wedding.brideName} & ${wedding.groomName}`,
              status: wedding.status,
              weddingDate: wedding.weddingDate,
            }
          : null,
        currentStageIndex,
        totalStages: 10,
        lastUpdatedAt: ref.updatedAt,
      };
    });

  return items;
}

export async function getOrganizerEarnings(organizerId: string) {
  const commissions = await OrganizerCommission.find({ organizerId })
    .populate('weddingId', 'weddingCode brideName groomName weddingDate status')
    .populate('referralId', 'referredContactName referralCode')
    .sort({ createdAt: -1 })
    .lean();

  let totalEligible = 0;
  let pending = 0;
  let approved = 0;
  let onHold = 0;
  let paid = 0;
  let reversed = 0;
  let payableBalance = 0;

  for (const c of commissions) {
    if (c.eligibilityStatus === 'eligible' || c.eligibilityStatus === 'approved') {
      totalEligible += c.calculatedAmount;
    }
    if (c.eligibilityStatus === 'pending') {
      pending += c.calculatedAmount;
    }
    if (c.eligibilityStatus === 'approved') {
      approved += c.calculatedAmount;
      if (c.settlementStatus === 'unsettled') {
        payableBalance += c.calculatedAmount;
      }
    }
    if (c.settlementStatus === 'processing' || c.settlementStatus === 'requested') {
      onHold += c.calculatedAmount;
    }
    if (c.settlementStatus === 'settled') {
      paid += c.calculatedAmount;
    }
    if (c.eligibilityStatus === 'ineligible') {
      reversed += c.calculatedAmount;
    }
  }

  return {
    summary: {
      totalEligible: Math.round(totalEligible * 100) / 100,
      pending: Math.round(pending * 100) / 100,
      approved: Math.round(approved * 100) / 100,
      onHold: Math.round(onHold * 100) / 100,
      paid: Math.round(paid * 100) / 100,
      reversed: Math.round(reversed * 100) / 100,
      payableBalance: Math.round(payableBalance * 100) / 100,
    },
    breakdown: commissions,
  };
}

export async function listOrganizerCommissions(organizerId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { organizerId };
  if (query.eligibilityStatus && query.eligibilityStatus !== 'all') {
    filter.eligibilityStatus = String(query.eligibilityStatus);
  }
  if (query.settlementStatus && query.settlementStatus !== 'all') {
    filter.settlementStatus = String(query.settlementStatus);
  }
  if (query.weddingId && query.weddingId !== 'all') {
    filter.weddingId = String(query.weddingId);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ commissionCode: rx }, { 'ruleSnapshot.name': rx }];
  }
  if (query.startDate || query.endDate) {
    const range: Record<string, Date> = {};
    if (query.startDate) range.$gte = new Date(String(query.startDate));
    if (query.endDate) range.$lte = new Date(String(query.endDate));
    filter.createdAt = range;
  }

  return paginateQuery(
    OrganizerCommission,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'calculatedAmount', 'basisAmount', 'eligibilityStatus', 'settlementStatus'],
    },
    [
      { path: 'weddingId', select: 'weddingCode brideName groomName status' },
      { path: 'referralId', select: 'referredContactName referralCode' },
    ]
  );
}

export async function getOrganizerCommissionDetail(organizerId: string, commissionId: string) {
  const commission = await OrganizerCommission.findOne({ _id: commissionId, organizerId })
    .populate('weddingId', 'weddingCode brideName groomName weddingDate status')
    .populate('referralId', 'referredContactName referralCode status')
    .populate('settlementRecordId', 'settlementCode netPayoutAmount payoutMode bankUtrOrProviderPayoutId payoutExecutionStatus bankConfirmedAt')
    .lean();
  if (!commission) throw new AppError(404, 'Commission record not found', 'NOT_FOUND');
  return commission;
}

export async function getOrganizerSettlementBalance(organizerId: string) {
  const [approvedUnsettled, minPayoutSetting] = await Promise.all([
    OrganizerCommission.find({
      organizerId,
      eligibilityStatus: 'approved',
      settlementStatus: 'unsettled',
    }).lean(),
    SystemSetting.findOne({ key: 'organizer_min_payout_amount' }).lean(),
  ]);

  const availableBalance = approvedUnsettled.reduce((sum, c) => sum + c.calculatedAmount, 0);
  const minimumPayoutAmount = typeof minPayoutSetting?.value === 'number' ? minPayoutSetting.value : 0;

  return {
    availableBalance: Math.round(availableBalance * 100) / 100,
    minimumPayoutAmount,
    eligibleCommissionCount: approvedUnsettled.length,
    eligibleCommissions: approvedUnsettled.map((c) => ({
      id: c._id,
      commissionCode: c.commissionCode,
      calculatedAmount: c.calculatedAmount,
      weddingId: c.weddingId,
    })),
  };
}

export async function listOrganizerSettlementRequests(organizerId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {
    beneficiaryType: 'organizer',
    beneficiaryId: organizerId,
  };
  if (query.status && query.status !== 'all') {
    filter.status = String(query.status);
  }
  return paginateQuery(SettlementRequest, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: String(query.sortBy || 'createdAt'),
    sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
    allowedSortFields: ['createdAt', 'requestedAmount', 'netPayableAmount', 'status'],
  });
}

export async function createOrganizerSettlementRequest(
  organizerId: string,
  userId: string,
  data: { requestedAmount: number; remarks?: string },
  req: Request
) {
  const requestedAmount = Number(data.requestedAmount);
  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    throw new AppError(400, 'Requested amount must be greater than zero', 'INVALID_AMOUNT');
  }

  const existingPending = await SettlementRequest.findOne({
    beneficiaryType: 'organizer',
    beneficiaryId: organizerId,
    status: { $in: ['pending', 'under_review'] },
  }).lean();

  if (existingPending) {
    throw new AppError(
      409,
      'You already have a settlement request pending review. Please wait for it to be processed or cancel it first.',
      'DUPLICATE_SETTLEMENT_REQUEST'
    );
  }

  const balanceInfo = await getOrganizerSettlementBalance(organizerId);
  if (balanceInfo.availableBalance <= 0) {
    throw new AppError(400, 'No approved commission balance available for settlement', 'INSUFFICIENT_BALANCE');
  }
  if (requestedAmount > balanceInfo.availableBalance) {
    throw new AppError(
      400,
      `Requested amount (${requestedAmount}) exceeds available payable balance (${balanceInfo.availableBalance})`,
      'EXCEEDS_AVAILABLE_BALANCE'
    );
  }
  if (balanceInfo.minimumPayoutAmount > 0 && requestedAmount < balanceInfo.minimumPayoutAmount) {
    throw new AppError(
      400,
      `Minimum payout requirement is ${balanceInfo.minimumPayoutAmount}`,
      'BELOW_MINIMUM_PAYOUT'
    );
  }

  // Select approved unsettled commissions covering the requested amount
  const approvedCommissions = await OrganizerCommission.find({
    organizerId,
    eligibilityStatus: 'approved',
    settlementStatus: 'unsettled',
  }).sort({ createdAt: 1 });

  let covered = 0;
  const selectedIds: mongoose.Types.ObjectId[] = [];
  for (const c of approvedCommissions) {
    if (covered >= requestedAmount) break;
    selectedIds.push(c._id as mongoose.Types.ObjectId);
    covered += c.calculatedAmount;
  }

  const feeCalc = await calculatePlatformFee(requestedAmount, 'settlement');
  const netPayable = Math.max(1, feeCalc.netAmount);

  const reqDoc = await SettlementRequest.create({
    requestCode: generateCode('SRQ'),
    beneficiaryType: 'organizer',
    beneficiaryId: organizerId,
    requestedAmount,
    platformFeeDeducted: feeCalc.feeAmount,
    taxDeducted: feeCalc.taxAmount,
    netPayableAmount: netPayable,
    sourceTransactionIds: selectedIds,
    status: 'pending',
    requestedBy: userId,
    remarks: data.remarks?.trim(),
  });

  await OrganizerCommission.updateMany(
    { _id: { $in: selectedIds } },
    { $set: { settlementStatus: 'requested' } }
  );

  await recordAuditLog({
    req,
    userId,
    role: 'organizer',
    action: 'ORGANIZER_SETTLEMENT_REQUESTED',
    module: 'organizer_settlements',
    recordId: String(reqDoc._id),
    newValues: { requestCode: reqDoc.requestCode, requestedAmount, netPayableAmount: netPayable },
  });

  return reqDoc;
}

export async function cancelOrganizerSettlementRequest(
  organizerId: string,
  userId: string,
  requestId: string,
  req: Request
) {
  const sReq = await SettlementRequest.findOne({
    _id: requestId,
    beneficiaryType: 'organizer',
    beneficiaryId: organizerId,
  });
  if (!sReq) {
    throw new AppError(404, 'Settlement request not found', 'NOT_FOUND');
  }
  if (sReq.status !== 'pending') {
    throw new AppError(409, 'Only pending settlement requests can be cancelled', 'CANNOT_CANCEL');
  }
  sReq.status = 'rejected';
  sReq.rejectionReason = 'Cancelled by organizer';
  await sReq.save();

  if (sReq.sourceTransactionIds?.length) {
    await OrganizerCommission.updateMany(
      { _id: { $in: sReq.sourceTransactionIds }, settlementStatus: 'requested' },
      { $set: { settlementStatus: 'unsettled' } }
    );
  }

  await recordAuditLog({
    req,
    userId,
    role: 'organizer',
    action: 'ORGANIZER_SETTLEMENT_CANCELLED',
    module: 'organizer_settlements',
    recordId: requestId,
  });

  return sReq;
}

export async function listOrganizerPaymentHistory(organizerId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {
    beneficiaryType: 'organizer',
    beneficiaryId: organizerId,
  };
  if (query.status && query.status !== 'all') {
    filter.payoutExecutionStatus = String(query.status);
  }
  return paginateQuery(
    SettlementRecord,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'bankConfirmedAt', 'netPayoutAmount', 'payoutExecutionStatus'],
    },
    [{ path: 'settlementRequestId', select: 'requestCode requestedAmount createdAt' }]
  );
}

export async function getOrganizerPaymentDetail(organizerId: string, paymentId: string) {
  const record = await SettlementRecord.findOne({
    _id: paymentId,
    beneficiaryType: 'organizer',
    beneficiaryId: organizerId,
  })
    .populate('settlementRequestId', 'requestCode requestedAmount platformFeeDeducted taxDeducted netPayableAmount createdAt')
    .lean();
  if (!record) throw new AppError(404, 'Payment record not found', 'NOT_FOUND');
  return record;
}

export async function listOrganizerNotifications(userId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { recipientUserId: userId };
  if (query.isRead === 'true') filter.isRead = true;
  if (query.isRead === 'false') filter.isRead = false;
  if (query.channel && query.channel !== 'all') filter.channel = String(query.channel);

  return paginateQuery(Notification, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
}

export async function markOrganizerNotificationRead(userId: string, notificationId: string) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientUserId: userId },
    { isRead: true, readAt: new Date(), deliveryStatus: 'read' },
    { new: true }
  );
  if (!updated) throw new AppError(404, 'Notification not found', 'NOT_FOUND');
  return updated;
}

export async function markAllOrganizerNotificationsRead(userId: string) {
  await Notification.updateMany(
    { recipientUserId: userId, isRead: false },
    { isRead: true, readAt: new Date(), deliveryStatus: 'read' }
  );
  return { updated: true };
}

export async function listOrganizerSupportTickets(organizerEmail: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {
    requesterType: 'organizer',
    requesterEmail: organizerEmail.toLowerCase(),
  };
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.priority && query.priority !== 'all') filter.priority = String(query.priority);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ ticketNumber: rx }, { subject: rx }];
  }

  return paginateQuery(
    SupportTicket,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'priority', 'status', 'ticketNumber'],
    },
    [{ path: 'weddingId', select: 'weddingCode brideName groomName' }]
  );
}

export async function getOrganizerSupportTicketDetail(organizerEmail: string, ticketId: string) {
  const ticket = await SupportTicket.findOne({
    _id: ticketId,
    requesterType: 'organizer',
    requesterEmail: organizerEmail.toLowerCase(),
  })
    .populate('weddingId', 'weddingCode brideName groomName')
    .lean();
  if (!ticket) throw new AppError(404, 'Support ticket not found', 'NOT_FOUND');
  return ticket;
}

export async function listOrganizerAuditLogs(userId: string, query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { userId };
  if (query.module && query.module !== 'all') filter.module = String(query.module);
  if (query.action && query.action !== 'all') filter.action = String(query.action);
  if (query.startDate || query.endDate) {
    const range: Record<string, Date> = {};
    if (query.startDate) range.$gte = new Date(String(query.startDate));
    if (query.endDate) range.$lte = new Date(String(query.endDate));
    filter.createdAt = range;
  }
  return paginateQuery(AuditLog, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
}

export async function createOrganizerSupportTicket(
  organizer: { id: string; fullName: string; email: string },
  data: { subject: string; description: string; category?: string; priority?: string; weddingId?: string },
  req: Request
) {
  const ticket = await SupportTicket.create({
    ticketNumber: generateCode('TKT'),
    subject: data.subject.trim(),
    description: data.description.trim(),
    category: data.category || 'other',
    priority: data.priority || 'medium',
    requesterName: organizer.fullName,
    requesterEmail: organizer.email.toLowerCase(),
    requesterType: 'organizer',
    weddingId: data.weddingId || undefined,
    status: 'open',
  });

  await recordAuditLog({
    req,
    userId: req.user?.id,
    role: 'organizer',
    action: 'ORGANIZER_SUPPORT_TICKET_CREATED',
    module: 'organizer_support',
    recordId: String(ticket._id),
    newValues: { ticketNumber: ticket.ticketNumber, category: ticket.category },
  });

  return ticket;
}

export async function replyToOrganizerSupportTicket(
  organizerEmail: string,
  ticketId: string,
  note: string,
  req: Request
) {
  const ticket = await SupportTicket.findOne({
    _id: ticketId,
    requesterType: 'organizer',
    requesterEmail: organizerEmail.toLowerCase(),
  });
  if (!ticket) throw new AppError(404, 'Support ticket not found', 'NOT_FOUND');

  ticket.internalNotes.push({
    note: note.trim(),
    authorId: req.user!.id as never,
    authorName: req.user!.name,
    createdAt: new Date(),
  });
  await ticket.save();

  return ticket;
}

export async function getOrganizerSettings(userId: string) {
  const user = await User.findById(userId).select('preferences lastLoginAt updatedAt').lean();
  return {
    preferences: user?.preferences ?? {
      emailNotifications: true,
      smsNotifications: true,
      inAppNotifications: true,
    },
    lastLoginAt: user?.lastLoginAt,
  };
}

export async function updateOrganizerSettings(
  userId: string,
  preferences: { emailNotifications?: boolean; smsNotifications?: boolean; inAppNotifications?: boolean },
  req: Request
) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');

  user.preferences = {
    emailNotifications: preferences.emailNotifications ?? user.preferences?.emailNotifications ?? true,
    smsNotifications: preferences.smsNotifications ?? user.preferences?.smsNotifications ?? true,
    inAppNotifications: preferences.inAppNotifications ?? user.preferences?.inAppNotifications ?? true,
  };
  await user.save();

  await recordAuditLog({
    req,
    userId,
    role: 'organizer',
    action: 'ORGANIZER_SETTINGS_UPDATED',
    module: 'organizer_settings',
  });

  return user.preferences;
}
