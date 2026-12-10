import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB Atlas / MongoDB instance using Mongoose.
 * Falls back to public DNS resolvers if the local router rejects SRV lookups.
 * @param {string} [uriOverride] Optional connection string for tests or overrides.
 */
export async function connectDatabase(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined.');
  }

  mongoose.set('strictQuery', true);

  const options = {
    autoIndex: env.nodeEnv !== 'production',
    serverSelectionTimeoutMS: 10000,
  };

  try {
    await mongoose.connect(uri, options);
  } catch (error) {
    const isSrvDnsError =
      uri.startsWith('mongodb+srv://') &&
      /querySrv|EREFUSED|ECONNREFUSED|ETIMEOUT/i.test(error?.message || '');

    if (!isSrvDnsError) {
      throw error;
    }

    dns.setServers(['8.8.8.8', '1.1.1.1']);
    await mongoose.connect(uri, options);
  }

  return mongoose.connection;
}

/**
 * Gracefully close the active Mongoose connection.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
