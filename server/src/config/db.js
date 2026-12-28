import mongoose from 'mongoose';

/**
 * Connect to MongoDB. Throws on failure so the process exits early
 * rather than silently starting with no database.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  await mongoose.connect(uri);
  console.log(`[db] MongoDB connected: ${mongoose.connection.host}`);

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err);
  });
}
