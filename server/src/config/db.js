import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB. Throws on failure so the process exits early
 * rather than silently starting with no database.
 */
export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  // Mongoose's default is to wait 30 s before giving up on an unreachable
  // server, which looks like a hang on startup. Fail fast instead.
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 10_000 });
  console.log(`[db] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err);
  });
}
