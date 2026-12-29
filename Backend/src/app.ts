import path from 'node:path';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import { getEnv } from './config/env.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { sanitizeInputs } from './middleware/sanitize.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { openApiSpec } from './docs/openapi.js';

import authRoutes from './routes/auth.routes.js';
import realtimeRoutes from './routes/realtime.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import weddingsRoutes from './routes/weddings.routes.js';
import organizersRoutes from './routes/organizers.routes.js';
import organizerPortalRoutes from './routes/organizerPortal.routes.js';
import familyPortalRoutes from './routes/familyPortal.routes.js';
import collectorPortalRoutes from './routes/collectorPortal.routes.js';
import userPortalRoutes from './routes/userPortal.routes.js';
import { createFamilyRouter } from './routes/families.routes.js';
import guestsRoutes from './routes/guests.routes.js';
import moiCardsRoutes from './routes/moiCards.routes.js';
import moiTransactionsRoutes from './routes/moiTransactions.routes.js';
import giftsRoutes from './routes/gifts.routes.js';
import goldGiftsRoutes from './routes/goldGifts.routes.js';
import eventTypesRoutes from './routes/eventTypes.routes.js';
import publicGreetingRoutes from './routes/publicGreeting.routes.js';
import referralsRoutes from './routes/referrals.routes.js';
import travelRoutes from './routes/travel.routes.js';
import invitationsRoutes from './routes/invitations.routes.js';
import collectionExecutivesRoutes from './routes/collectionExecutives.routes.js';
import financeRoutes from './routes/finance.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import {
  auditLogsRouter,
  notificationsRouter,
  settingsRouter,
  supportRouter,
  usersRouter,
} from './routes/adminOps.routes.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(
    compression({
      filter: (req, res) => {
        if (req.path.startsWith('/api/v1/realtime')) return false;
        return compression.filter(req, res);
      },
    })
  );
  app.use(cookieParser());
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as Request).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeInputs);

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
  }

  app.use('/api', apiRateLimiter);

  app.get('/api/v1/health', (_req: Request, res: Response) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      success: dbConnected,
      status: dbConnected ? 'healthy' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1', (req: Request, res: Response, next) => {
    if (req.path === '/health' || mongoose.connection.readyState === 1) {
      return next();
    }
    res.status(503).json({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
      message: 'MongoDB is not connected. Verify MONGODB_URI and database server availability.',
    });
  });

  app.get('/api/docs/openapi.json', (_req: Request, res: Response) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/realtime', realtimeRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/weddings', weddingsRoutes);
  app.use('/api/v1/organizers', organizersRoutes);
  app.use('/api/v1/organizer-portal', organizerPortalRoutes);
  app.use('/api/v1/family-portal', familyPortalRoutes);
  app.use('/api/v1/collector-portal', collectorPortalRoutes);
  app.use('/api/v1/user-portal', userPortalRoutes);
  app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR || 'uploads')));
  app.use('/api/v1/bride-families', createFamilyRouter('bride'));
  app.use('/api/v1/groom-families', createFamilyRouter('groom'));
  app.use('/api/v1/host-families', createFamilyRouter('host'));
  app.use('/api/v1/event-types', eventTypesRoutes);
  app.use('/api/v1/public', publicGreetingRoutes);
  app.use('/api/v1/referrals', referralsRoutes);
  app.use('/api/v1/guests', guestsRoutes);
  app.use('/api/v1/moi-cards', moiCardsRoutes);
  app.use('/api/v1/moi-transactions', moiTransactionsRoutes);
  app.use('/api/v1/gifts', giftsRoutes);
  app.use('/api/v1/gold-gifts', goldGiftsRoutes);
  app.use('/api/v1/travel', travelRoutes);
  app.use('/api/v1/invitations', invitationsRoutes);
  app.use('/api/v1/collection-executives', collectionExecutivesRoutes);
  app.use('/api/v1/finance', financeRoutes);
  app.use('/api/v1/reports', reportsRoutes);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/support', supportRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/settings', settingsRouter);
  app.use('/api/v1/audit-logs', auditLogsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
