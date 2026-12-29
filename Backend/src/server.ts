import { connectLocalOrConfiguredDatabase, disconnectDatabase } from './config/db.js';
import { getEnv } from './config/env.js';
import { logger } from './config/logger.js';
import {
  bootstrapPermissionsAndRoles,
  ensureSuperAdminUser,
} from './services/bootstrap.service.js';
import { createApp } from './app.js';

async function startServer() {
  const env = getEnv();
  await connectLocalOrConfiguredDatabase(env.MONGODB_URI);
  await bootstrapPermissionsAndRoles();

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Super Administrator';
  if (adminEmail && adminPassword && adminPassword.length >= 10) {
    const seeded = await ensureSuperAdminUser({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
    });
    if (seeded.created) {
      logger.info('Bootstrapped initial Super Admin user', { email: seeded.user.email });
    }
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`Super Admin API server listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
      docsUrl: `${env.API_BASE_URL.replace('/api/v1', '')}/api/docs`,
    });
  });

  const shutdown = async () => {
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  logger.error('Failed to start Super Admin API server', {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
