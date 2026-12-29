import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { logger } from './logger.js';

let localMongoServer: { stop: () => Promise<boolean>; getUri: () => string } | null = null;

export async function connectDatabase(uri: string): Promise<typeof mongoose> {
  if (!uri) {
    throw new Error('Cannot connect to MongoDB: connection URI is empty.');
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    autoIndex: process.env.NODE_ENV !== 'production',
  });
  logger.info('Connected to MongoDB', {
    host: conn.connection.host,
    dbName: conn.connection.name,
  });
  return conn;
}

export async function connectLocalOrConfiguredDatabase(configuredUri?: string): Promise<typeof mongoose> {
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
      dbName: 'wedding_moi_super_admin',
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });

  const localUri = localMongoServer.getUri();
  logger.info('Started local persistent MongoDB server', { dbPath });
  return connectDatabase(localUri);
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
  if (localMongoServer) {
    await localMongoServer.stop();
    localMongoServer = null;
    logger.info('Stopped local MongoDB server');
  }
}
