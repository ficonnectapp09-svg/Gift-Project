import bcrypt from 'bcryptjs';
import { Router, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { authenticate, requireAdminPortal } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validateSchema } from '../middleware/validate.js';
import { EventOwnerAssignment, User } from '../models/index.js';
import * as authService from '../services/auth.service.js';
import { mapUserFromInvitationOrReferral } from '../services/smartInvitation.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { changePasswordSchema, loginSchema } from '../validators/domain.validator.js';
import { EMAIL_REGEX, isValidIndianPhone, normalizeIndianPhone, validateNewPassword } from '../validators/common.validator.js';

const router = Router();

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const isProd = getEnv().NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post(
  '/register',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rawPhone = String(req.body?.phone || '').trim();
    const phone = rawPhone ? normalizeIndianPhone(rawPhone) : undefined;
    const password = String(req.body?.password || '');

    if (!name) {
      throw new AppError(400, 'Full name is required.', 'VALIDATION_ERROR');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new AppError(400, 'Enter a valid email address.', 'VALIDATION_ERROR');
    }
    if (rawPhone && !isValidIndianPhone(rawPhone)) {
      throw new AppError(400, 'Enter a valid 10-digit Indian mobile number.', 'VALIDATION_ERROR');
    }
    const pwdError = validateNewPassword(password);
    if (pwdError) {
      throw new AppError(400, pwdError, 'VALIDATION_ERROR');
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    if (phone) {
      const existingPhone = await User.findOne({ phone }).lean();
      if (existingPhone) {
        throw new AppError(409, 'An account with this mobile number already exists', 'PHONE_EXISTS');
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await User.create({
      name,
      email,
      phone,
      passwordHash,
      userType: 'guest',
      status: 'active',
    });

    await mapUserFromInvitationOrReferral({
      user: createdUser,
      invitationToken: req.body?.invitationToken,
      referralCode: req.body?.referralCode,
      slug: req.body?.slug,
    }).catch(() => {});

    const result = await authService.loginUnified(email, password, req);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.status(201).json({ success: true, data: result });
  })
);

router.post(
  '/login',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      throw new AppError(400, 'Email/mobile and password are required', 'VALIDATION_ERROR');
    }
    const result = await authService.loginUnified(identifier, password, req);
    if (req.body?.invitationToken || req.body?.referralCode || req.body?.slug) {
      const userDoc = await User.findById(result.user.id);
      if (userDoc) {
        await mapUserFromInvitationOrReferral({
          user: userDoc,
          invitationToken: req.body?.invitationToken,
          referralCode: req.body?.referralCode,
          slug: req.body?.slug,
        }).catch(() => {});
      }
    }
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/demo-login',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.loginDemoUser(req);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/otp/request',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || req.body?.phone || req.body?.email || '').trim();
    if (!identifier) {
      throw new AppError(400, 'Email or mobile number is required', 'VALIDATION_ERROR');
    }
    res.json({
      success: true,
      message: 'Please use password login or account recovery for verified authentication.',
    });
  })
);

router.post(
  '/otp/verify',
  authRateLimiter,
  asyncHandler(async (_req: Request, res: Response) => {
    throw new AppError(400, 'Use password login or /auth/reset-password to authenticate securely.', 'OTP_DISABLED');
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = (req.body?.refreshToken as string | undefined) || (req.cookies?.refreshToken as string | undefined);
    if (!refreshToken) {
      throw new AppError(401, 'Refresh token missing', 'AUTH_MISSING_REFRESH');
    }
    const result = await authService.refreshAdminTokens(refreshToken);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    await authService.logoutAdmin(req.user!.id, req);
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const [activeEventOwnerships, completedEventOwnershipCount] = await Promise.all([
      authService.getActiveEventOwnershipsForUser(req.user!.id),
      EventOwnerAssignment.countDocuments({
        userId: req.user!.id,
        status: { $in: ['completed', 'revoked'] },
      }),
    ]);
    res.json({ success: true, data: { ...req.user, activeEventOwnerships, completedEventOwnershipCount } });
  })
);

router.patch(
  '/me/password',
  authenticate,
  validateSchema(changePasswordSchema),
  asyncHandler(async (req: Request, res: Response) => {
    await authService.changeOwnPassword(req.user!.id, req.body.currentPassword, req.body.newPassword, req);
    res.json({ success: true, message: 'Password updated successfully' });
  })
);

router.post(
  '/forgot-password',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    if (!identifier) {
      throw new AppError(400, 'Email or mobile number is required', 'VALIDATION_ERROR');
    }
    const result = await authService.requestUserPasswordReset(identifier, req);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/reset-password',
  authRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    const otp = String(req.body?.otp || req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const pwdError = validateNewPassword(newPassword);
    if (!identifier || !otp) {
      throw new AppError(400, 'Identifier and recovery code are required.', 'VALIDATION_ERROR');
    }
    if (pwdError) {
      throw new AppError(400, pwdError, 'VALIDATION_ERROR');
    }
    const result = await authService.resetUserPassword(identifier, otp, newPassword, req);
    res.json({ success: true, data: result });
  })
);

export default router;
