import { env, assertServerEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { app } from './app.js';

// Process bootstrap only: validate config, connect to MongoDB, then listen.
try {
  assertServerEnv();
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`[server] Running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  // Listen errors (typically EADDRINUSE) arrive as an event, not an exception.
  server.on('error', (err) => {
    console.error('[server] Failed to listen:', err.message);
    process.exit(1);
  });
} catch (err) {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
}
