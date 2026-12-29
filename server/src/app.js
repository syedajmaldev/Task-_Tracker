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

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(cors({
  origin: env.clientOrigin,
  credentials: true,
}));
app.use(express.json());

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
