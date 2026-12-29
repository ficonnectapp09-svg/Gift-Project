import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { Organizer } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticateOrganizer = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const cookieToken = req.cookies?.accessToken;
  const token = bearerToken || cookieToken;

  if (!token) {
    throw new AppError(401, 'Authentication required', 'AUTH_MISSING_TOKEN');
  }

  let payload;
  try {
    payload = jwt.verify(token, getEnv().JWT_ACCESS_SECRET);
  } catch {
    throw new AppError(401, 'Invalid or expired access token', 'AUTH_INVALID_TOKEN');
  }

  if (payload.type !== 'access' || !payload.sub) {
    throw new AppError(401, 'Invalid token type', 'AUTH_INVALID_TOKEN_TYPE');
  }

  const organizer = await Organizer.findById(payload.sub).lean();
  if (!organizer) {
    throw new AppError(401, 'Organizer account not found', 'AUTH_NOT_FOUND');
  }
  if (organizer.tokenVersion !== payload.tokenVersion) {
    throw new AppError(401, 'Session has been revoked', 'AUTH_SESSION_REVOKED');
  }
  if (!organizer.isActive) {
    throw new AppError(403, 'Organizer account is inactive', 'ORGANIZER_INACTIVE');
  }
  if (organizer.approvalStatus !== 'approved') {
    throw new AppError(
      403,
      `Organizer account is ${organizer.approvalStatus}. Only approved organizers can access this portal.`,
      'ORGANIZER_NOT_APPROVED'
    );
  }

  req.organizer = {
    id: String(organizer._id),
    organizerCode: organizer.organizerCode,
    referralCode: organizer.referralCode,
    fullName: organizer.fullName,
    email: organizer.email,
    phone: organizer.phone,
    approvalStatus: organizer.approvalStatus,
    kycVerified: Boolean(organizer.kycVerified),
  };

  next();
});
