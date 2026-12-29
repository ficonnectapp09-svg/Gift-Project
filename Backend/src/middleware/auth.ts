import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import {
  AdminRole,
  BrideFamily,
  CollectionAssignment,
  CollectionExecutive,
  EventOwnerAssignment,
  GroomFamily,
  HostFamily,
  Organizer,
  User,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

interface AccessTokenPayload {
  sub: string;
  email: string;
  tokenVersion: number;
  type: 'access';
}

export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const cookieToken = req.cookies?.accessToken as string | undefined;
  const token = bearerToken || cookieToken;

  if (!token) {
    throw new AppError(401, 'Authentication required', 'AUTH_MISSING_TOKEN');
  }

  let payload: AccessTokenPayload;
  try {
    payload = jwt.verify(token, getEnv().JWT_ACCESS_SECRET) as AccessTokenPayload;
  } catch {
    throw new AppError(401, 'Invalid or expired access token', 'AUTH_INVALID_TOKEN');
  }

  if (payload.type !== 'access' || !payload.sub) {
    throw new AppError(401, 'Invalid token type', 'AUTH_INVALID_TOKEN_TYPE');
  }

  const user = await User.findById(payload.sub).lean();
  if (!user || user.status !== 'active') {
    throw new AppError(401, 'Account is inactive or not found', 'AUTH_USER_INACTIVE');
  }

  if (user.tokenVersion !== payload.tokenVersion) {
    throw new AppError(401, 'Session has been revoked', 'AUTH_SESSION_REVOKED');
  }

  const role = user.roleId ? await AdminRole.findById(user.roleId).lean() : null;
  if (user.userType === 'admin' && (!role || !role.isActive)) {
    throw new AppError(403, 'Assigned administrative role is inactive or missing', 'RBAC_ROLE_INACTIVE');
  }

  const basePermissions = new Set<string>(role?.permissions ?? []);
  for (const extra of user.customPermissions ?? []) {
    basePermissions.add(extra);
  }
  for (const denied of user.deniedPermissions ?? []) {
    basePermissions.delete(denied);
  }

  req.user = {
    id: String(user._id),
    email: user.email,
    name: user.name,
    userType: user.userType,
    roleId: role ? String(role._id) : undefined,
    roleName: role?.name ?? user.userType,
    roleSlug: role?.slug ?? user.userType,
    permissions: Array.from(basePermissions),
    familySideScope: user.familySideScope ?? null,
    isDemo: Boolean(user.isDemo),
  };

  next();
});

export const optionalAuthenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const cookieToken = req.cookies?.accessToken as string | undefined;
  const token = bearerToken || cookieToken;

  if (!token) {
    next();
    return;
  }

  try {
    const payload = jwt.verify(token, getEnv().JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (payload.type === 'access' && payload.sub) {
      const user = await User.findById(payload.sub).lean();
      if (user && user.status === 'active' && user.tokenVersion === payload.tokenVersion) {
        req.user = {
          id: String(user._id),
          email: user.email,
          name: user.name,
          userType: user.userType,
          roleName: user.userType,
          roleSlug: user.userType,
          permissions: [],
          familySideScope: user.familySideScope ?? null,
          isDemo: Boolean(user.isDemo),
        };
      }
    }
  } catch {
    // Optional auth: ignore invalid/expired tokens for public endpoints
  }

  next();
});

export function requireAdminPortal(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user || req.user.userType !== 'admin') {
    throw new AppError(403, 'Super Admin portal access restricted to administrative users', 'RBAC_ADMIN_ONLY');
  }
  next();
}

export const requireOrganizerPortal = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user || req.user.userType !== 'organizer') {
    throw new AppError(403, 'Event Organizer portal access restricted to organizer accounts', 'RBAC_ORGANIZER_ONLY');
  }
  const organizer = await Organizer.findOne({
    $or: [{ userId: req.user.id }, { email: req.user.email }],
  }).lean();
  if (!organizer) {
    throw new AppError(403, 'Organizer profile not linked to this account', 'ORGANIZER_PROFILE_MISSING');
  }
  if (!organizer.isActive) {
    throw new AppError(403, 'Organizer account is inactive', 'ORGANIZER_INACTIVE');
  }
  if (organizer.approvalStatus !== 'approved') {
    throw new AppError(
      403,
      `Organizer account is ${organizer.approvalStatus}. Only approved organizers can access the portal.`,
      'ORGANIZER_NOT_APPROVED'
    );
  }
  req.organizer = {
    id: String(organizer._id),
    organizerCode: organizer.organizerCode,
    referralCode: organizer.referralCode,
    fullName: organizer.fullName,
    email: organizer.email,
    approvalStatus: organizer.approvalStatus,
    kycVerified: Boolean(organizer.kycVerified),
  };
  next();
});

export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
    }
    if (req.user.roleSlug === 'super_admin') {
      return next();
    }
    const granted = new Set(req.user.permissions);
    const hasAll = requiredPermissions.every((perm) => granted.has(perm));
    if (!hasAll) {
      throw new AppError(
        403,
        `Insufficient permissions. Required: ${requiredPermissions.join(', ')}`,
        'RBAC_FORBIDDEN'
      );
    }
    next();
  };
}

export const requireFamilyPortal = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required', 'AUTH_MISSING_TOKEN');
  }

  const requestedWeddingId =
    (req.headers['x-wedding-id'] as string | undefined) || (req.query.weddingId as string | undefined);

  // 1. Check dynamic EventOwnerAssignment first (supports Normal User -> Event Owner lifecycle & multi-event switching)
  const assignmentQuery: Record<string, unknown> = {
    userId: req.user.id,
    status: 'active',
  };
  if (requestedWeddingId) {
    assignmentQuery.weddingId = requestedWeddingId;
  }

  const activeAssignment = await EventOwnerAssignment.findOne(assignmentQuery).sort({ activatedAt: -1 }).lean();
  if (activeAssignment) {
    const fam =
      activeAssignment.familySide === 'groom'
        ? await GroomFamily.findById(activeAssignment.familyId).lean()
        : activeAssignment.familySide === 'host'
          ? await HostFamily.findById(activeAssignment.familyId).lean()
          : await BrideFamily.findById(activeAssignment.familyId).lean();

    if (fam && fam.accountStatus === 'active') {
      const ev = await Wedding.findById(activeAssignment.weddingId).select('status').lean();
      if (ev && !['completed', 'cancelled', 'rejected'].includes(String(ev.status))) {
        req.familyContext = {
          familyId: String(fam._id),
          familySide: activeAssignment.familySide,
          weddingId: String(activeAssignment.weddingId),
          familyCode: fam.familyCode,
          familyHeadName: fam.familyHeadName,
        };
        next();
        return;
      }
      if (ev && ['completed', 'cancelled'].includes(String(ev.status))) {
        throw new AppError(
          403,
          'Your event has been completed. You can view your lifetime event and gift history through the Gift Project User Website or User Mobile Application.',
          'EVENT_COMPLETED_REVOKED'
        );
      }
    }
  }

  // 2. Fallback to legacy static family userType accounts
  if (
    req.user.userType !== 'bride_family' &&
    req.user.userType !== 'groom_family' &&
    req.user.userType !== 'host_family'
  ) {
    throw new AppError(403, 'No active Event Owner permissions found for this account', 'RBAC_FAMILY_ONLY');
  }
  const familySide =
    req.user.userType === 'groom_family' ? 'groom' : req.user.userType === 'host_family' ? 'host' : 'bride';
  const family =
    familySide === 'groom'
      ? await GroomFamily.findOne({ userId: req.user.id }).lean()
      : familySide === 'host'
        ? await HostFamily.findOne({ userId: req.user.id }).lean()
        : await BrideFamily.findOne({ userId: req.user.id }).lean();

  if (!family) {
    throw new AppError(403, 'Family profile not linked to this account', 'FAMILY_PROFILE_MISSING');
  }
  if (family.accountStatus !== 'active') {
    throw new AppError(403, `Family account is ${family.accountStatus}`, 'FAMILY_INACTIVE');
  }
  const weddingId =
    requestedWeddingId && family.assignedWeddings?.some((w) => String(w) === requestedWeddingId)
      ? requestedWeddingId
      : family.assignedWeddings?.[0]
        ? String(family.assignedWeddings[0])
        : '';
  if (!weddingId) {
    throw new AppError(403, 'No wedding assigned to this family account', 'FAMILY_WEDDING_MISSING');
  }
  const legacyWedding = await Wedding.findById(weddingId).select('status').lean();
  if (!legacyWedding || ['completed', 'cancelled', 'rejected'].includes(String(legacyWedding.status))) {
    throw new AppError(
      403,
      'Your event has been completed. You can view your lifetime event and gift history through the Gift Project User Website or User Mobile Application.',
      'EVENT_COMPLETED_REVOKED'
    );
  }
  req.familyContext = {
    familyId: String(family._id),
    familySide,
    weddingId,
    familyCode: family.familyCode,
    familyHeadName: family.familyHeadName,
  };
  next();
});

export const requireCollectorPortal = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user || req.user.userType !== 'collection_executive') {
    throw new AppError(403, 'Collector portal access restricted to Moi Collector accounts', 'RBAC_COLLECTOR_ONLY');
  }
  const executive = await CollectionExecutive.findOne({ userId: req.user.id }).lean();
  if (!executive) {
    throw new AppError(403, 'Collector profile not linked to this account', 'COLLECTOR_PROFILE_MISSING');
  }
  if (executive.status !== 'active') {
    throw new AppError(403, `Collector account is ${executive.status}`, 'COLLECTOR_INACTIVE');
  }
  const assignment = await CollectionAssignment.findOne({
    executiveId: executive._id,
    status: { $in: ['assigned', 'active'] },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!assignment) {
    throw new AppError(403, 'No active wedding assignment found for this collector', 'COLLECTOR_ASSIGNMENT_MISSING');
  }

  const familySide =
    assignment.familySideAccess === 'groom' || req.user.familySideScope === 'groom'
      ? 'groom'
      : assignment.familySideAccess === 'host' || req.user.familySideScope === 'host'
        ? 'host'
        : 'bride';

  req.collectorContext = {
    executiveId: String(executive._id),
    executiveCode: executive.executiveCode,
    fullName: executive.fullName,
    weddingId: String(assignment.weddingId),
    familySide,
    assignmentId: String(assignment._id),
  };
  next();
});

export function assertServicePermission(actorPermissions: string[], roleSlug: string, permission: string): void {
  if (roleSlug === 'super_admin') {
    return;
  }
  if (!actorPermissions.includes(permission)) {
    throw new AppError(403, `Service-level authorization failed for ${permission}`, 'RBAC_SERVICE_FORBIDDEN');
  }
}
