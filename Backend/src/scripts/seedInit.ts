import dotenv from 'dotenv';
import { connectLocalOrConfiguredDatabase, disconnectDatabase } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  bootstrapPermissionsAndRoles,
  ensureSuperAdminUser,
} from '../services/bootstrap.service.js';

dotenv.config();

async function runSeed() {
  const env = getEnv();
  await connectLocalOrConfiguredDatabase(env.MONGODB_URI);

  const { permissionsCount, rolesCount } = await bootstrapPermissionsAndRoles();
  logger.info('Bootstrapped permissions and default admin roles', {
    permissionsCount,
    rolesCount,
  });

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Super Administrator';

  if (adminEmail && adminPassword) {
    if (adminPassword.length < 10) {
      throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters.');
    }
    const result = await ensureSuperAdminUser({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
    });
    logger.info(result.created ? 'Created initial Super Admin user' : 'Super Admin user already exists', {
      email: result.user.email,
    });
  } else {
    logger.warn(
      'SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD not set. Roles and permissions were initialized, without creating an admin user.'
    );
  }

  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  logger.error('Bootstrap seed failed', { error: err instanceof Error ? err.message : String(err) });
  await disconnectDatabase();
  process.exit(1);
});
