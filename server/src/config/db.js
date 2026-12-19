import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connect to MongoDB using Mongoose.
 * Returns the Mongoose connection or null if no URI is configured.
 */
export async function connectDB(uri) {
  if (!uri) {
    console.warn('[db] MONGODB_URI is not set. Skipping database connection.');
    return null;
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`[db] MongoDB connected: ${conn.connection.host}`);
  return conn;
}

/**
 * Return human-readable Mongoose connection state.
 */
export function getDBStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}
