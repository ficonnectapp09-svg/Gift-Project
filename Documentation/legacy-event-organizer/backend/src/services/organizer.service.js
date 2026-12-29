import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import {
  AuditLog,
  Commission,
  Notification,
  Organizer,
  OrganizerReferral,
  Payment,
  ReferredFamily,
  Settlement,
  SupportTicket,
  SystemSetting,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { recordAuditLog } from './audit.service.js';
import { calculateSettlementPlatformFee } from './finance.service.js';

function buildTokens(organizer) {
  const env = getEnv();
  const accessToken = jwt.sign(
    { sub: String(organizer._id), email: organizer.email, tokenVersion: organizer.tokenVersion, type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
  const refreshToken = jwt.sign(
    { sub: String(organizer._id), tokenVersion: organizer.tokenVersion, type: 'refresh' },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );
  return { accessToken, refreshToken };
}

function formatOrganizerSession(organizer) {
  return {
    user: {
      id: String(organizer._id),
      name: organizer.fullName,
      email: organizer.email,
      phone: organizer.phone,
      userType: 'organizer',
      avatarUrl: organizer.profilePhotoUrl,
      lastLoginAt: organizer.lastLoginAt,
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

export async function loginOrganizer(identifier, password, req) {
  const normalized = identifier.trim();
  const isEmail = normalized.includes('@');
  const organizer = await Organizer.findOne(
    isEmail ? { email: normalized.toLowerCase() } : { phone: normalized }
  ).select('+passwordHash');

  if (!organizer || !(await organizer.comparePassword(password))) {
    await recordAuditLog({
      req,
      actorEmail: normalized.toLowerCase(),
      action: 'ORGANIZER_LOGIN_FAILED',
      module: 'organizer_auth',
      reason: 'Invalid credentials',
    });
    throw new AppError(401, 'Invalid email/mobile or password', 'AUTH_INVALID_CREDENTIALS');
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

  organizer.lastLoginAt = new Date();
  await organizer.save();

  const tokens = buildTokens(organizer);

  await recordAuditLog({
    req,
    organizerId: organizer._id,
    actorEmail: organizer.email,
    action: 'ORGANIZER_LOGIN_SUCCESS',
    module: 'organizer_auth',
    recordId: String(organizer._id),
  });

  return { ...tokens, ...formatOrganizerSession(organizer) };
}

export async function refreshOrganizerTokens(refreshToken) {
  let payload;
  try {
    payload = jwt.verify(refreshToken, getEnv().JWT_REFRESH_SECRET);
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token', 'AUTH_INVALID_REFRESH');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new AppError(401, 'Invalid refresh token payload', 'AUTH_INVALID_REFRESH');
  }

  const organizer = await Organizer.findById(payload.sub).lean();
  if (!organizer || !organizer.isActive || organizer.approvalStatus !== 'approved' || organizer.tokenVersion !== payload.tokenVersion) {
    throw new AppError(401, 'Refresh session no longer valid', 'AUTH_SESSION_REVOKED');
  }

  const tokens = buildTokens(organizer);
  return { ...tokens, ...formatOrganizerSession(organizer) };
}

export async function logoutOrganizer(organizerId, req, revokeAllDevices = false) {
  if (revokeAllDevices) {
    await Organizer.findByIdAndUpdate(organizerId, { $inc: { tokenVersion: 1 } });
  }
  await recordAuditLog({
    req,
    organizerId,
    action: revokeAllDevices ? 'ORGANIZER_LOGOUT_ALL' : 'ORGANIZER_LOGOUT',
    module: 'organizer_auth',
  });
}

export async function requestPasswordReset(email, req) {
  const normalized = email.trim().toLowerCase();
  const organizer = await Organizer.findOne({ email: normalized, isActive: true });
  if (!organizer) {
    return { message: 'If an organizer account exists with that email, a password reset link has been generated.' };
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  organizer.resetPasswordTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  organizer.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await organizer.save();

  await recordAuditLog({
    req,
    organizerId: organizer._id,
    actorEmail: organizer.email,
    action: 'ORGANIZER_PASSWORD_RESET_REQUESTED',
    module: 'organizer_auth',
  });

  return {
    message: 'If an organizer account exists with that email, a password reset link has been generated.',
    ...(getEnv().NODE_ENV !== 'production' ? { resetToken: rawToken } : {}),
  };
}

export async function resetPasswordWithToken(token, newPassword, req) {
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
  const organizer = await Organizer.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!organizer) {
    throw new AppError(400, 'Invalid or expired password reset token', 'INVALID_RESET_TOKEN');
  }

  organizer.passwordHash = await bcrypt.hash(newPassword, 12);
  organizer.resetPasswordTokenHash = undefined;
  organizer.resetPasswordExpiresAt = undefined;
  organizer.tokenVersion += 1;
  await organizer.save();

  await recordAuditLog({
    req,
    organizerId: organizer._id,
    actorEmail: organizer.email,
    action: 'ORGANIZER_PASSWORD_RESET_COMPLETED',
    module: 'organizer_auth',
  });
}

export async function changeOrganizerPassword(organizerId, currentPassword, newPassword, req) {
  const organizer = await Organizer.findById(organizerId).select('+passwordHash');
  if (!organizer || !(await organizer.comparePassword(currentPassword))) {
    throw new AppError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }
  organizer.passwordHash = await bcrypt.hash(newPassword, 12);
  organizer.tokenVersion += 1;
  await organizer.save();

  await recordAuditLog({
    req,
    organizerId,
    actorEmail: organizer.email,
    action: 'ORGANIZER_PASSWORD_CHANGED',
    module: 'organizer_auth',
  });
}

export async function getOrganizerDashboard(organizerId, query) {
  const orgObjectId = new mongoose.Types.ObjectId(organizerId);

  const dateFilter = {};
  if (query.startDate || query.endDate) {
    const range = {};
    if (query.startDate) range.$gte = new Date(String(query.startDate));
    if (query.endDate) range.$lte = new Date(String(query.endDate));
    dateFilter.createdAt = range;
  }

  const refFilter = { organizerId: orgObjectId, ...dateFilter };
  if (query.referralStatus && query.referralStatus !== 'all') refFilter.status = String(query.referralStatus);

  const weddingFilter = { organizerId: orgObjectId, isArchived: false, ...dateFilter };
  if (query.weddingStatus && query.weddingStatus !== 'all') weddingFilter.status = String(query.weddingStatus);

  const commFilter = { organizerId: orgObjectId, ...dateFilter };
  if (query.commissionStatus && query.commissionStatus !== 'all') commFilter.eligibilityStatus = String(query.commissionStatus);

  const [referrals, familiesCount, weddings, commissions, settlements, payments, notifications] = await Promise.all([
    OrganizerReferral.find(refFilter).populate('weddingId', 'weddingCode brideName groomName status weddingDate').sort({ createdAt: -1 }).lean(),
    ReferredFamily.countDocuments({ organizerId: orgObjectId }),
    Wedding.find(weddingFilter).sort({ createdAt: -1 }).lean(),
    Commission.find(commFilter).populate('weddingId', 'weddingCode brideName groomName').sort({ createdAt: -1 }).lean(),
    Settlement.find({ organizerId: orgObjectId }).sort({ createdAt: -1 }).lean(),
    Payment.find({ organizerId: orgObjectId }).sort({ createdAt: -1 }).lean(),
    Notification.find({ organizerId: orgObjectId }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const totalReferrals = referrals.length;
  const pendingReferrals = referrals.filter((r) => ['clicked', 'registered', 'wedding_created'].includes(r.status)).length;
  const approvedReferrals = referrals.filter((r) => ['wedding_approved', 'qualified'].includes(r.status)).length;
  const rejectedReferrals = referrals.filter((r) => r.status === 'rejected').length;

  const totalWeddingsReferred = weddings.length;
  const activeWeddings = weddings.filter((w) => ['approved', 'upcoming', 'ongoing'].includes(w.status)).length;
  const completedWeddings = weddings.filter((w) => w.status === 'completed').length;

  let eligibleCommission = 0;
  let pendingCommission = 0;
  let approvedCommission = 0;
  let paidCommission = 0;

  for (const c of commissions) {
    if (c.eligibilityStatus === 'eligible' || c.eligibilityStatus === 'approved') eligibleCommission += c.calculatedAmount;
    if (c.eligibilityStatus === 'pending') pendingCommission += c.calculatedAmount;
    if (c.eligibilityStatus === 'approved' && c.settlementStatus !== 'settled') approvedCommission += c.calculatedAmount;
    if (c.settlementStatus === 'settled') paidCommission += c.calculatedAmount;
  }

  const pendingSettlements = settlements
    .filter((s) => ['pending', 'under_review', 'approved'].includes(s.status))
    .reduce((acc, s) => acc + s.netPayableAmount, 0);

  const monthKey = (d) => {
    const dt = new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  };
  const monthlyMap = new Map();
  const ensureMonth = (m) => {
    if (!monthlyMap.has(m)) monthlyMap.set(m, { month: m, referrals: 0, qualified: 0, weddings: 0, commission: 0, settled: 0 });
    return monthlyMap.get(m);
  };

  for (const r of referrals) {
    const entry = ensureMonth(monthKey(r.createdAt));
    entry.referrals += 1;
    if (['wedding_approved', 'qualified'].includes(r.status)) entry.qualified += 1;
  }
  for (const w of weddings) ensureMonth(monthKey(w.createdAt)).weddings += 1;
  for (const c of commissions) ensureMonth(monthKey(c.createdAt)).commission += c.calculatedAmount;
  for (const p of payments) {
    if (p.payoutExecutionStatus === 'bank_payout_confirmed') ensureMonth(monthKey(p.createdAt)).settled += p.netPayoutAmount;
  }

  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));
  const onboardingStatusBreakdown = [
    { stage: 'Submitted', count: referrals.filter((r) => ['clicked', 'registered'].includes(r.status)).length },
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
      totalFamiliesOnboarded: familiesCount,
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
    charts: { monthlySeries, onboardingStatusBreakdown },
    recentActivity: {
      latestReferrals: referrals.slice(0, 5),
      latestWeddings: weddings.slice(0, 5),
      latestCommissions: commissions.slice(0, 5),
      latestSettlements: settlements.slice(0, 5),
      notifications,
    },
  };
}

export async function getOrganizerProfile(organizerId) {
  const [organizer, recentActivity] = await Promise.all([
    Organizer.findById(organizerId).populate('commissionRuleId', 'ruleCode name calculationType percentageRate fixedAmount').lean(),
    AuditLog.find({ organizerId }).sort({ createdAt: -1 }).limit(15).lean(),
  ]);
  if (!organizer) throw new AppError(404, 'Organizer profile not found', 'NOT_FOUND');
  return { organizer, recentActivity };
}

export async function updateOrganizerProfile(organizerId, data, req) {
  const organizer = await Organizer.findById(organizerId);
  if (!organizer) throw new AppError(404, 'Organizer not found', 'NOT_FOUND');

  const allowedFields = ['fullName', 'companyName', 'phone', 'city', 'district', 'state', 'address', 'pincode'];
  const previous = {};
  const updates = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      previous[field] = organizer[field];
      organizer[field] = String(data[field]).trim();
      updates[field] = organizer[field];
    }
  }

  if (data.bankDetails && typeof data.bankDetails === 'object') {
    const b = data.bankDetails;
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

  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_PROFILE_UPDATED',
    module: 'organizer_profile',
    recordId: organizerId,
    previousValues: previous,
    newValues: updates,
  });

  return organizer;
}

export async function updateOrganizerPhoto(organizerId, photoUrl, req) {
  const organizer = await Organizer.findByIdAndUpdate(organizerId, { profilePhotoUrl: photoUrl }, { new: true });
  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_PHOTO_UPDATED',
    module: 'organizer_profile',
    recordId: organizerId,
  });
  return organizer;
}

export async function getReferralCodeOverview(organizerId, origin) {
  const organizer = await Organizer.findById(organizerId).lean();
  if (!organizer) throw new AppError(404, 'Organizer not found', 'NOT_FOUND');

  const baseUrl = origin || getEnv().CLIENT_ORIGIN.split(',')[0].trim();
  const referralLink = `${baseUrl}/register?ref=${encodeURIComponent(organizer.referralCode)}`;
  const qrCodeDataUrl = await QRCode.toDataURL(referralLink, { width: 260, margin: 2 });

  const [recentRegistrations, totalCount, qualifiedCount, pendingCount] = await Promise.all([
    OrganizerReferral.find({ organizerId }).populate('weddingId', 'weddingCode brideName groomName status weddingDate').sort({ createdAt: -1 }).limit(25).lean(),
    OrganizerReferral.countDocuments({ organizerId }),
    OrganizerReferral.countDocuments({ organizerId, status: { $in: ['wedding_approved', 'qualified'] } }),
    OrganizerReferral.countDocuments({ organizerId, status: { $in: ['clicked', 'registered', 'wedding_created'] } }),
  ]);

  return {
    referralCode: organizer.referralCode,
    organizerCode: organizer.organizerCode,
    referralLink,
    qrCodeDataUrl,
    stats: { totalCount, qualifiedCount, pendingCount },
    recentRegistrations,
  };
}

export async function validateReferralCode(code) {
  const organizer = await Organizer.findOne({
    referralCode: code.trim().toUpperCase(),
    approvalStatus: 'approved',
    isActive: true,
  })
    .select('organizerCode fullName companyName referralCode')
    .lean();

  if (!organizer) throw new AppError(404, 'Referral code is invalid or inactive', 'INVALID_REFERRAL_CODE');
  return {
    valid: true,
    referralCode: organizer.referralCode,
    organizerCode: organizer.organizerCode,
    organizerName: organizer.fullName,
    companyName: organizer.companyName,
  };
}

export async function listOrganizerReferrals(organizerId, query) {
  const filter = { organizerId };
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.familySide && query.familySide !== 'all') filter.familySide = String(query.familySide);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ referredContactName: rx }, { referredEmail: rx }, { referredPhone: rx }, { referralCode: rx }];
  }
  if (query.startDate || query.endDate) {
    const range = {};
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
      sortOrder: query.sortOrder || 'desc',
      allowedSortFields: ['createdAt', 'updatedAt', 'status', 'referredContactName'],
    },
    [{ path: 'weddingId', select: 'weddingCode brideName groomName weddingDate status district state' }]
  );
}

export async function createOrganizerReferral(organizerId, referralCode, data, req) {
  const phone = data.referredPhone.trim();
  const email = data.referredEmail?.trim().toLowerCase();

  const duplicateFilter = [{ referredPhone: phone }];
  if (email) duplicateFilter.push({ referredEmail: email });

  const existing = await OrganizerReferral.findOne({ $or: duplicateFilter, status: { $ne: 'rejected' } }).lean();
  if (existing) {
    throw new AppError(409, 'A referral for this family contact already exists on the platform.', 'DUPLICATE_REFERRAL');
  }

  const referral = await OrganizerReferral.create({
    organizerId,
    referralCode,
    referredContactName: data.referredContactName.trim(),
    referredPhone: phone,
    referredEmail: email || undefined,
    familySide: data.familySide,
    status: 'registered',
    notes: data.notes?.trim(),
  });

  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_REFERRAL_SUBMITTED',
    module: 'organizer_referrals',
    recordId: String(referral._id),
    newValues: { referredContactName: referral.referredContactName, familySide: referral.familySide },
  });

  return referral;
}

export async function getOrganizerReferralDetail(organizerId, referralId) {
  const referral = await OrganizerReferral.findOne({ _id: referralId, organizerId })
    .populate('weddingId', 'weddingCode brideName groomName weddingDate venue district state status approvedAt')
    .lean();
  if (!referral) throw new AppError(404, 'Referral not found', 'NOT_FOUND');
  return referral;
}

export async function addReferralFollowUpNote(organizerId, referralId, note, req) {
  const referral = await OrganizerReferral.findOne({ _id: referralId, organizerId });
  if (!referral) throw new AppError(404, 'Referral not found', 'NOT_FOUND');
  referral.followUpNotes = referral.followUpNotes || [];
  referral.followUpNotes.push({ note: note.trim(), createdAt: new Date() });
  await referral.save();

  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_REFERRAL_NOTE_ADDED',
    module: 'organizer_referrals',
    recordId: referralId,
  });

  return referral;
}

export async function listReferredFamilies(organizerId, query) {
  const filter = { organizerId };
  if (query.familySide && query.familySide !== 'all') filter.familySide = String(query.familySide);
  if (query.approvalStatus && query.approvalStatus !== 'all') filter.approvalStatus = String(query.approvalStatus);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ familyCode: rx }, { familyHeadName: rx }, { contactPersonName: rx }, { phone: rx }];
  }
  return paginateQuery(ReferredFamily, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: String(query.sortBy || 'createdAt'),
    sortOrder: query.sortOrder || 'desc',
    allowedSortFields: ['createdAt', 'familyHeadName', 'approvalStatus'],
  });
}

export async function getReferredFamilyDetail(organizerId, familyId) {
  const family = await ReferredFamily.findOne({ _id: familyId, organizerId }).lean();
  if (!family) throw new AppError(404, 'Referred family not found', 'NOT_FOUND');
  return family;
}

export async function listOrganizerWeddings(organizerId, query) {
  const filter = { organizerId, isArchived: false };
  if (query.status && query.status !== 'all') filter.status = String(query.status);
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
      sortOrder: query.sortOrder || 'desc',
      allowedSortFields: ['weddingDate', 'createdAt', 'status', 'weddingCode'],
    },
    [
      { path: 'brideFamilyId', select: 'familyCode familyHeadName approvalStatus kycVerified' },
      { path: 'groomFamilyId', select: 'familyCode familyHeadName approvalStatus kycVerified' },
    ]
  );
}

export async function getOrganizerWeddingDetail(organizerId, weddingId) {
  const wedding = await Wedding.findOne({ _id: weddingId, organizerId, isArchived: false })
    .populate('brideFamilyId', 'familyCode familyHeadName contactPersonName approvalStatus kycVerified')
    .populate('groomFamilyId', 'familyCode familyHeadName contactPersonName approvalStatus kycVerified')
    .lean();
  if (!wedding) throw new AppError(404, 'Wedding not found or not assigned to your organizer account', 'NOT_FOUND');

  const [referral, commission] = await Promise.all([
    OrganizerReferral.findOne({ organizerId, weddingId }).lean(),
    Commission.findOne({ organizerId, weddingId }).select('commissionCode calculatedAmount eligibilityStatus settlementStatus createdAt').lean(),
  ]);
  return { wedding, referral, commission };
}

export async function getOrganizerOnboardingTracker(organizerId) {
  const referrals = await OrganizerReferral.find({ organizerId })
    .populate({ path: 'weddingId', select: 'weddingCode brideName groomName weddingDate status approvedAt createdAt brideFamilyId groomFamilyId' })
    .sort({ updatedAt: -1 })
    .lean();

  return Promise.all(
    referrals.map(async (ref) => {
      const wedding = ref.weddingId;
      const [brideFam, groomFam] = await Promise.all([
        wedding?.brideFamilyId ? ReferredFamily.findById(wedding.brideFamilyId).select('approvalStatus kycVerified').lean() : null,
        wedding?.groomFamilyId ? ReferredFamily.findById(wedding.groomFamilyId).select('approvalStatus kycVerified').lean() : null,
      ]);

      const familyVerified = Boolean(brideFam?.approvalStatus === 'approved' || groomFam?.approvalStatus === 'approved');
      const familyCreated = Boolean(brideFam || groomFam);
      const weddingCreated = Boolean(wedding);
      const weddingApproved = Boolean(wedding && ['approved', 'upcoming', 'ongoing', 'completed'].includes(wedding.status));
      const completed = ref.status === 'qualified' || Boolean(wedding && wedding.status === 'completed');

      let currentStageIndex = 1;
      if (ref.status === 'rejected' || wedding?.status === 'rejected') currentStageIndex = 0;
      else if (completed) currentStageIndex = 10;
      else if (weddingApproved) currentStageIndex = 9;
      else if (weddingCreated && wedding?.status === 'pending_approval') currentStageIndex = 8;
      else if (weddingCreated) currentStageIndex = 7;
      else if (familyVerified) currentStageIndex = 6;
      else if (familyCreated) currentStageIndex = 4;
      else if (ref.status === 'registered') currentStageIndex = 2;

      return {
        referralId: ref._id,
        referralCode: ref.referralCode,
        contactName: ref.referredContactName || 'Referred Family',
        familySide: ref.familySide || null,
        status: ref.status,
        rejectionReason: ref.rejectionReason,
        wedding: wedding
          ? { id: wedding._id, weddingCode: wedding.weddingCode, title: `${wedding.brideName} & ${wedding.groomName}`, status: wedding.status, weddingDate: wedding.weddingDate }
          : null,
        currentStageIndex,
        totalStages: 10,
        lastUpdatedAt: ref.updatedAt,
      };
    })
  );
}

export async function getOrganizerEarnings(organizerId) {
  const commissions = await Commission.find({ organizerId })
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
    if (c.eligibilityStatus === 'eligible' || c.eligibilityStatus === 'approved') totalEligible += c.calculatedAmount;
    if (c.eligibilityStatus === 'pending') pending += c.calculatedAmount;
    if (c.eligibilityStatus === 'approved') {
      approved += c.calculatedAmount;
      if (c.settlementStatus === 'unsettled') payableBalance += c.calculatedAmount;
    }
    if (c.settlementStatus === 'processing' || c.settlementStatus === 'requested') onHold += c.calculatedAmount;
    if (c.settlementStatus === 'settled') paid += c.calculatedAmount;
    if (c.eligibilityStatus === 'ineligible') reversed += c.calculatedAmount;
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

export async function listOrganizerCommissions(organizerId, query) {
  const filter = { organizerId };
  if (query.eligibilityStatus && query.eligibilityStatus !== 'all') filter.eligibilityStatus = String(query.eligibilityStatus);
  if (query.settlementStatus && query.settlementStatus !== 'all') filter.settlementStatus = String(query.settlementStatus);
  if (query.weddingId && query.weddingId !== 'all') filter.weddingId = String(query.weddingId);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ commissionCode: rx }, { 'ruleSnapshot.name': rx }];
  }
  if (query.startDate || query.endDate) {
    const range = {};
    if (query.startDate) range.$gte = new Date(String(query.startDate));
    if (query.endDate) range.$lte = new Date(String(query.endDate));
    filter.createdAt = range;
  }

  return paginateQuery(
    Commission,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: query.sortOrder || 'desc',
      allowedSortFields: ['createdAt', 'calculatedAmount', 'basisAmount', 'eligibilityStatus', 'settlementStatus'],
    },
    [
      { path: 'weddingId', select: 'weddingCode brideName groomName status' },
      { path: 'referralId', select: 'referredContactName referralCode' },
    ]
  );
}

export async function getOrganizerCommissionDetail(organizerId, commissionId) {
  const commission = await Commission.findOne({ _id: commissionId, organizerId })
    .populate('weddingId', 'weddingCode brideName groomName weddingDate status')
    .populate('referralId', 'referredContactName referralCode status')
    .populate('settlementRecordId', 'settlementCode netPayoutAmount payoutMode bankUtrOrProviderPayoutId payoutExecutionStatus bankConfirmedAt')
    .lean();
  if (!commission) throw new AppError(404, 'Commission record not found', 'NOT_FOUND');
  return commission;
}

export async function getOrganizerSettlementBalance(organizerId) {
  const [approvedUnsettled, minPayoutSetting] = await Promise.all([
    Commission.find({ organizerId, eligibilityStatus: 'approved', settlementStatus: 'unsettled' }).lean(),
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

export async function listOrganizerSettlementRequests(organizerId, query) {
  const filter = { organizerId };
  if (query.status && query.status !== 'all') filter.status = String(query.status);

  return paginateQuery(Settlement, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: String(query.sortBy || 'createdAt'),
    sortOrder: query.sortOrder || 'desc',
    allowedSortFields: ['createdAt', 'requestedAmount', 'netPayableAmount', 'status'],
  });
}

export async function getOrganizerSettlementDetail(organizerId, settlementId) {
  const settlement = await Settlement.findOne({ _id: settlementId, organizerId })
    .populate('sourceCommissionIds', 'commissionCode calculatedAmount eligibilityStatus')
    .lean();
  if (!settlement) throw new AppError(404, 'Settlement request not found', 'NOT_FOUND');
  return settlement;
}

export async function createOrganizerSettlementRequest(organizerId, data, req) {
  const requestedAmount = Number(data.requestedAmount);
  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    throw new AppError(400, 'Requested amount must be greater than zero', 'INVALID_AMOUNT');
  }

  const existingPending = await Settlement.findOne({
    organizerId,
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
    throw new AppError(400, `Requested amount (${requestedAmount}) exceeds available payable balance (${balanceInfo.availableBalance})`, 'EXCEEDS_AVAILABLE_BALANCE');
  }
  if (balanceInfo.minimumPayoutAmount > 0 && requestedAmount < balanceInfo.minimumPayoutAmount) {
    throw new AppError(400, `Minimum payout requirement is ${balanceInfo.minimumPayoutAmount}`, 'BELOW_MINIMUM_PAYOUT');
  }

  const approvedCommissions = await Commission.find({
    organizerId,
    eligibilityStatus: 'approved',
    settlementStatus: 'unsettled',
  }).sort({ createdAt: 1 });

  let covered = 0;
  const selectedIds = [];
  for (const c of approvedCommissions) {
    if (covered >= requestedAmount) break;
    selectedIds.push(c._id);
    covered += c.calculatedAmount;
  }

  const feeCalc = await calculateSettlementPlatformFee(requestedAmount);
  const netPayable = Math.max(1, feeCalc.netAmount);

  const reqDoc = await Settlement.create({
    requestCode: generateCode('SRQ'),
    organizerId,
    requestedAmount,
    platformFeeDeducted: feeCalc.feeAmount,
    taxDeducted: feeCalc.taxAmount,
    netPayableAmount: netPayable,
    sourceCommissionIds: selectedIds,
    status: 'pending',
    remarks: data.remarks?.trim(),
  });

  await Commission.updateMany({ _id: { $in: selectedIds } }, { $set: { settlementStatus: 'requested' } });

  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_SETTLEMENT_REQUESTED',
    module: 'organizer_settlements',
    recordId: String(reqDoc._id),
    newValues: { requestCode: reqDoc.requestCode, requestedAmount, netPayableAmount: netPayable },
  });

  return reqDoc;
}

export async function cancelOrganizerSettlementRequest(organizerId, requestId, req) {
  const sReq = await Settlement.findOne({ _id: requestId, organizerId });
  if (!sReq) throw new AppError(404, 'Settlement request not found', 'NOT_FOUND');
  if (sReq.status !== 'pending') throw new AppError(409, 'Only pending settlement requests can be cancelled', 'CANNOT_CANCEL');

  sReq.status = 'rejected';
  sReq.rejectionReason = 'Cancelled by organizer';
  await sReq.save();

  if (sReq.sourceCommissionIds?.length) {
    await Commission.updateMany(
      { _id: { $in: sReq.sourceCommissionIds }, settlementStatus: 'requested' },
      { $set: { settlementStatus: 'unsettled' } }
    );
  }

  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_SETTLEMENT_CANCELLED',
    module: 'organizer_settlements',
    recordId: requestId,
  });

  return sReq;
}

export async function listOrganizerPaymentHistory(organizerId, query) {
  const filter = { organizerId };
  if (query.status && query.status !== 'all') filter.payoutExecutionStatus = String(query.status);

  return paginateQuery(
    Payment,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: query.sortOrder || 'desc',
      allowedSortFields: ['createdAt', 'bankConfirmedAt', 'netPayoutAmount', 'payoutExecutionStatus'],
    },
    [{ path: 'settlementRequestId', select: 'requestCode requestedAmount createdAt' }]
  );
}

export async function getOrganizerPaymentDetail(organizerId, paymentId) {
  const record = await Payment.findOne({ _id: paymentId, organizerId })
    .populate('settlementRequestId', 'requestCode requestedAmount platformFeeDeducted taxDeducted netPayableAmount createdAt')
    .lean();
  if (!record) throw new AppError(404, 'Payment record not found', 'NOT_FOUND');
  return record;
}

export async function listOrganizerNotifications(organizerId, query) {
  const filter = { organizerId };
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

export async function markOrganizerNotificationRead(organizerId, notificationId) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, organizerId },
    { isRead: true, readAt: new Date(), deliveryStatus: 'read' },
    { new: true }
  );
  if (!updated) throw new AppError(404, 'Notification not found', 'NOT_FOUND');
  return updated;
}

export async function markAllOrganizerNotificationsRead(organizerId) {
  await Notification.updateMany({ organizerId, isRead: false }, { isRead: true, readAt: new Date(), deliveryStatus: 'read' });
  return { updated: true };
}

export async function listOrganizerSupportTickets(organizerId, query) {
  const filter = { organizerId };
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
      sortOrder: query.sortOrder || 'desc',
      allowedSortFields: ['createdAt', 'priority', 'status', 'ticketNumber'],
    },
    [{ path: 'weddingId', select: 'weddingCode brideName groomName' }]
  );
}

export async function createOrganizerSupportTicket(organizer, data, req) {
  const ticket = await SupportTicket.create({
    ticketNumber: generateCode('TKT'),
    organizerId: organizer.id,
    subject: data.subject.trim(),
    description: data.description.trim(),
    category: data.category || 'other',
    priority: data.priority || 'medium',
    weddingId: data.weddingId || undefined,
    status: 'open',
  });

  await recordAuditLog({
    req,
    organizerId: organizer.id,
    action: 'ORGANIZER_SUPPORT_TICKET_CREATED',
    module: 'organizer_support',
    recordId: String(ticket._id),
    newValues: { ticketNumber: ticket.ticketNumber, category: ticket.category },
  });

  return ticket;
}

export async function getOrganizerSupportTicketDetail(organizerId, ticketId) {
  const ticket = await SupportTicket.findOne({ _id: ticketId, organizerId })
    .populate('weddingId', 'weddingCode brideName groomName')
    .lean();
  if (!ticket) throw new AppError(404, 'Support ticket not found', 'NOT_FOUND');
  return ticket;
}

export async function replyToOrganizerSupportTicket(organizer, ticketId, note) {
  const ticket = await SupportTicket.findOne({ _id: ticketId, organizerId: organizer.id });
  if (!ticket) throw new AppError(404, 'Support ticket not found', 'NOT_FOUND');

  ticket.internalNotes.push({
    note: note.trim(),
    authorName: organizer.fullName,
    createdAt: new Date(),
  });
  await ticket.save();
  return ticket;
}

export async function getOrganizerSettings(organizerId) {
  const organizer = await Organizer.findById(organizerId).select('preferences lastLoginAt updatedAt').lean();
  return {
    preferences: organizer?.preferences ?? { emailNotifications: true, smsNotifications: true, inAppNotifications: true },
    lastLoginAt: organizer?.lastLoginAt,
  };
}

export async function updateOrganizerSettings(organizerId, preferences, req) {
  const organizer = await Organizer.findById(organizerId);
  if (!organizer) throw new AppError(404, 'Organizer not found', 'NOT_FOUND');

  organizer.preferences = {
    emailNotifications: preferences.emailNotifications ?? organizer.preferences?.emailNotifications ?? true,
    smsNotifications: preferences.smsNotifications ?? organizer.preferences?.smsNotifications ?? true,
    inAppNotifications: preferences.inAppNotifications ?? organizer.preferences?.inAppNotifications ?? true,
  };
  await organizer.save();

  await recordAuditLog({
    req,
    organizerId,
    action: 'ORGANIZER_SETTINGS_UPDATED',
    module: 'organizer_settings',
  });

  return organizer.preferences;
}

export async function listOrganizerAuditLogs(organizerId, query) {
  const filter = { organizerId };
  if (query.module && query.module !== 'all') filter.module = String(query.module);
  if (query.action && query.action !== 'all') filter.action = String(query.action);
  return paginateQuery(AuditLog, filter, {
    page: Number(query.page),
    limit: Number(query.limit),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
}
