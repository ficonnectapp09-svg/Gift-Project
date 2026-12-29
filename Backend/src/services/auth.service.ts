import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getEnv } from '../config/env.js';
import { AdminRole, EventOwnerAssignment, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { recordAuditLog } from './audit.service.js';
import { Request } from 'express';

interface RefreshTokenPayload {
  sub: string;
  tokenVersion: number;
  type: 'refresh';
}

function buildTokens(user: { _id: unknown; email: string; tokenVersion: number }) {
  const env = getEnv();
  const accessToken = jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      tokenVersion: user.tokenVersion,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  const refreshToken = jwt.sign(
    {
      sub: String(user._id),
      tokenVersion: user.tokenVersion,
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  return { accessToken, refreshToken };
}

function computeEffectivePermissions(
  rolePermissions: string[],
  customPermissions: string[],
  deniedPermissions: string[]
) {
  const set = new Set<string>(rolePermissions);
  for (const p of customPermissions) set.add(p);
  for (const p of deniedPermissions) set.delete(p);
  return Array.from(set);
}

export async function loginAdmin(email: string, password: string, req: Request) {
  const normalized = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalized }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    await recordAuditLog({
      req,
      userEmail: normalized,
      role: 'anonymous',
      action: 'LOGIN_FAILED',
      module: 'auth',
      reason: 'Invalid credentials',
    });
    throw new AppError(401, 'Invalid email or password', 'AUTH_INVALID_CREDENTIALS');
  }

  if (user.status !== 'active') {
    throw new AppError(403, `Account is ${user.status}. Contact Super Admin.`, 'AUTH_ACCOUNT_DISABLED');
  }

  if (user.userType !== 'admin') {
    throw new AppError(403, 'Access denied. Super Admin portal requires an administrative account.', 'AUTH_PORTAL_DENIED');
  }

  const role = user.roleId ? await AdminRole.findById(user.roleId).lean() : null;
  if (!role || !role.isActive) {
    throw new AppError(403, 'Assigned role is inactive or missing', 'RBAC_ROLE_INACTIVE');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = buildTokens(user);
  const permissions = computeEffectivePermissions(
    role.permissions ?? [],
    user.customPermissions ?? [],
    user.deniedPermissions ?? []
  );

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: role.name,
    action: 'LOGIN_SUCCESS',
    module: 'auth',
    recordId: String(user._id),
  });

  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      role: {
        id: String(role._id),
        name: role.name,
        slug: role.slug,
      },
      permissions,
      familySideScope: user.familySideScope ?? null,
      lastLoginAt: user.lastLoginAt,
    },
  };
}

const ACTIVE_WEDDING_STATUSES = ['approved', 'upcoming', 'ongoing', 'active'];

export async function getActiveEventOwnershipsForUser(userId: string) {
  const rows = await EventOwnerAssignment.find({ userId, status: 'active' })
    .populate('weddingId', 'weddingCode eventName brideName groomName honoreeName weddingDate status')
    .lean();
  return rows.filter((r) => {
    const w = r.weddingId as unknown as { status?: string } | null;
    return w && ACTIVE_WEDDING_STATUSES.includes(String(w.status || ''));
  });
}

export async function refreshAdminTokens(refreshToken: string) {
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
  if (!user || user.status !== 'active' || user.tokenVersion !== payload.tokenVersion) {
    throw new AppError(401, 'Refresh session no longer valid', 'AUTH_SESSION_REVOKED');
  }

  const role = user.roleId ? await AdminRole.findById(user.roleId).lean() : null;
  if (user.userType === 'admin' && (!role || !role.isActive)) {
    throw new AppError(403, 'Assigned role inactive', 'RBAC_ROLE_INACTIVE');
  }

  const tokens = buildTokens(user);
  const [activeEventOwnerships, completedEventOwnershipCount] = await Promise.all([
    getActiveEventOwnershipsForUser(String(user._id)),
    EventOwnerAssignment.countDocuments({ userId: user._id, status: { $in: ['completed', 'revoked'] } }),
  ]);

  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      userType: user.userType,
      role: role ? { id: String(role._id), name: role.name, slug: role.slug } : undefined,
      permissions: computeEffectivePermissions(
        role?.permissions ?? [],
        user.customPermissions ?? [],
        user.deniedPermissions ?? []
      ),
      familySideScope: user.familySideScope ?? null,
      activeEventOwnerships,
      completedEventOwnershipCount,
    },
  };
}

export async function loginUnified(identifier: string, password: string, req: Request) {
  const normalized = identifier.trim().toLowerCase();
  const user = await User.findOne({
    $or: [{ email: normalized }, { phone: identifier.trim() }],
  }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    await recordAuditLog({
      req,
      userEmail: normalized,
      role: 'anonymous',
      action: 'LOGIN_FAILED',
      module: 'auth',
      reason: 'Invalid credentials',
    });
    throw new AppError(401, 'Invalid email/mobile or password', 'AUTH_INVALID_CREDENTIALS');
  }

  if (user.status !== 'active') {
    throw new AppError(403, `Account is ${user.status}. Contact support.`, 'AUTH_ACCOUNT_DISABLED');
  }

  if (user.userType === 'admin') {
    return loginAdmin(user.email, password, req);
  }

  const allowedPortalTypes = ['bride_family', 'groom_family', 'host_family', 'collection_executive', 'guest'];
  if (!allowedPortalTypes.includes(user.userType)) {
    throw new AppError(403, 'Access denied for this portal.', 'AUTH_PORTAL_DENIED');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = buildTokens(user);
  const [activeEventOwnerships, completedEventOwnershipCount] = await Promise.all([
    getActiveEventOwnershipsForUser(String(user._id)),
    EventOwnerAssignment.countDocuments({ userId: user._id, status: { $in: ['completed', 'revoked'] } }),
  ]);

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: user.userType,
    action: 'LOGIN_SUCCESS',
    module: 'auth',
    recordId: String(user._id),
  });

  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      familySideScope: user.familySideScope ?? null,
      isDemo: Boolean(user.isDemo),
      avatarUrl: user.avatarUrl,
      preferredLanguage: user.preferredLanguage || 'en',
      activeEventOwnerships,
      completedEventOwnershipCount,
      lastLoginAt: user.lastLoginAt,
    },
  };
}

export async function loginDemoUser(req: Request) {
  const env = getEnv();
  if (!env.DEMO_LOGIN_ENABLED && env.NODE_ENV === 'production') {
    throw new AppError(403, 'Demo login is disabled in this environment', 'DEMO_LOGIN_DISABLED');
  }

  const demoEmail = env.DEMO_USER_EMAIL.toLowerCase();
  let user = await User.findOne({ email: demoEmail });
  if (!user) {
    const randomPassword = await bcrypt.hash(`Demo-${Date.now()}-${Math.random()}`, 10);
    user = await User.create({
      name: 'Demo Guest User',
      email: demoEmail,
      passwordHash: randomPassword,
      userType: 'guest',
      isDemo: true,
      status: 'active',
      preferredLanguage: 'en',
    });
  } else if (!user.isDemo) {
    throw new AppError(403, 'Configured demo email is not marked as a restricted demo account', 'DEMO_CONFIG_INVALID');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = buildTokens(user);

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    role: 'guest_demo',
    action: 'DEMO_LOGIN_SUCCESS',
    module: 'auth',
    recordId: String(user._id),
  });

  return {
    ...tokens,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      familySideScope: null,
      isDemo: true,
      avatarUrl: user.avatarUrl,
      preferredLanguage: user.preferredLanguage || 'en',
      lastLoginAt: user.lastLoginAt,
    },
  };
}

export async function logoutAdmin(userId: string, req: Request) {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
  await recordAuditLog({
    req,
    userId,
    action: 'LOGOUT',
    module: 'auth',
    recordId: userId,
  });
}

export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  req: Request
) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }
  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.tokenVersion += 1;
  await user.save();

  await recordAuditLog({
    req,
    userId,
    action: 'PASSWORD_CHANGED',
    module: 'auth',
    recordId: userId,
  });
}

export async function requestUserPasswordReset(identifier: string, req: Request) {
  const normalized = identifier.trim().toLowerCase();
  const user = await User.findOne({
    $or: [{ email: normalized }, { phone: identifier.trim() }],
    status: 'active',
  });

  if (!user) {
    // Return generic response to prevent account enumeration
    return { dispatched: true };
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
  user.resetPasswordTokenHash = otpHash;
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    action: 'PASSWORD_RESET_REQUESTED',
    module: 'auth',
    recordId: String(user._id),
  });

  const isProd = getEnv().NODE_ENV === 'production';
  return {
    dispatched: true,
    ...(!isProd ? { devOtp: otp } : {}),
  };
}

export async function resetUserPassword(identifier: string, otp: string, newPassword: string, req: Request) {
  const normalized = identifier.trim().toLowerCase();
  const otpHash = crypto.createHash('sha256').update(otp.trim()).digest('hex');

  const user = await User.findOne({
    $or: [{ email: normalized }, { phone: identifier.trim() }],
    resetPasswordTokenHash: otpHash,
    resetPasswordExpiresAt: { $gt: new Date() },
    status: 'active',
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new AppError(400, 'Invalid or expired recovery code', 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.tokenVersion += 1;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  await recordAuditLog({
    req,
    userId: String(user._id),
    userEmail: user.email,
    action: 'PASSWORD_RESET_COMPLETED',
    module: 'auth',
    recordId: String(user._id),
  });

  return { reset: true };
}
