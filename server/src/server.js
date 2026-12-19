import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

async function startServer() {
  try {
    await connectDB(env.mongodbUri);
  } catch (error) {
    console.error('[db] Failed to connect to MongoDB:', error.message);
    if (env.nodeEnv === 'production') {
      process.exit(1);
    }
    console.warn('[server] Continuing startup in development without active DB connection.');
  }

  app.listen(env.port, () => {
    console.log(`[server] EcoTrack API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
