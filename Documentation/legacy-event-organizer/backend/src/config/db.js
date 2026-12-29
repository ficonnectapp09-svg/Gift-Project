import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { logger } from './logger.js';

let localMongoServer = null;

export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB');
  }
  await mongoose.connect(uri);
  logger.info('Connected to MongoDB');
}

export async function connectLocalOrConfiguredDatabase(configuredUri) {
  const trimmed = configuredUri?.trim();
  if (trimmed) {
    return connectDatabase(trimmed);
  }

  const dbPath = path.resolve(process.cwd(), '.local-mongodb');
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(dbPath, { recursive: true });
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  localMongoServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'wedding_moi_organizer',
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });

  const localUri = localMongoServer.getUri();
  logger.info('Started local persistent MongoDB server', { dbPath });
  return connectDatabase(localUri);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (localMongoServer) {
    await localMongoServer.stop();
    localMongoServer = null;
  }
}
