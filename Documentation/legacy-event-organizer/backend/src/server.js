import { connectLocalOrConfiguredDatabase } from './config/db.js';
import { getEnv } from './config/env.js';
import { logger } from './config/logger.js';
import { createApp } from './app.js';
import { registerBackgroundJobs } from './jobs/index.js';
import { ensureDevSeedOrganizer } from './scripts/seedDev.js';

async function bootstrap() {
  const env = getEnv();
  await connectLocalOrConfiguredDatabase(env.MONGODB_URI);
  if (env.NODE_ENV !== 'production') {
    await ensureDevSeedOrganizer();
  }
  registerBackgroundJobs();

  const app = createApp();
  app.listen(env.PORT, () => {
    logger.info(`Event Organizer Backend listening on port ${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start Event Organizer Backend', { error: err?.message || String(err) });
  process.exit(1);
});
