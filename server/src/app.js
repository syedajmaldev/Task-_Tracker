import express from 'express';
import cors from 'cors';

import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import taskRoutes from './routes/task.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * The Express app with no I/O side effects: importing this file neither
 * connects to MongoDB nor opens a port (index.js does both). Keeping them
 * apart lets a test import `app` and drive it with an HTTP client.
 */
export const app = express();

// Don't advertise the framework (and its version family) to every client.
app.disable('x-powered-by');

// ── Middleware ─────────────────────────────────────────────────────────────
// The JWT travels in the Authorization header, not a cookie, so browsers
// never need to send credentials cross-origin; leaving that off is the
// narrower setting.
app.use(cors({ origin: env.clientOrigin }));

// The largest legitimate body is a task with a 2000-character description,
// a few kilobytes at most. A small cap rejects oversized payloads early with
// 413 instead of buffering Express's default 100 kb of junk per request.
app.use(express.json({ limit: '16kb' }));

// ── Routes ─────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth',  authRoutes);
app.use('/api/tasks', taskRoutes);

// ── 404 for unmatched routes ───────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Centralized error handler (must be last) ───────────────────────────────
app.use(errorHandler);
