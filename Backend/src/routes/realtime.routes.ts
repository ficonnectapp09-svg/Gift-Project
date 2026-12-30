import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { User } from '../models/index.js';
import { registerSseClient } from '../services/realtime.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/events',
  asyncHandler(async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : undefined;
    const cookieToken = req.cookies?.accessToken as string | undefined;
    const token = bearer || queryToken || cookieToken;

    if (!token) {
      throw new AppError(401, 'Authentication required for realtime stream', 'AUTH_MISSING_TOKEN');
    }

    let payload: { sub: string; tokenVersion: number; type: string };
    try {
      payload = jwt.verify(token, getEnv().JWT_ACCESS_SECRET) as { sub: string; tokenVersion: number; type: string };
    } catch {
      throw new AppError(401, 'Invalid or expired access token', 'AUTH_INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub).select('userType status tokenVersion').lean();
    if (!user || user.status !== 'active' || user.tokenVersion !== payload.tokenVersion) {
      throw new AppError(401, 'Session invalid', 'AUTH_INVALID_SESSION');
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const clientId = crypto.randomUUID();
    const unregister = registerSseClient(clientId, String(user._id), user.userType, res);
    res.write(`event: connected\ndata: ${JSON.stringify({ clientId, userId: String(user._id) })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        unregister();
      }
    }, 25000);

    const onEnd = () => {
      clearInterval(keepAlive);
      unregister();
    };
    res.on('close', onEnd);
    res.on('error', onEnd);
  })
);

export default router;
