import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { RequestValidationError } from '../utils/httpError.js';

/**
 * Express itself falls back to 500 when an error carries a status outside
 * 4xx/5xx; do the same, because res.status() throws on a non-integer or
 * out-of-range value and a throwing error handler would hang the request.
 */
function resolveStatus(err) {
  const status = err.statusCode ?? err.status;
  return Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
}

const fail = (res, status, message, extra) =>
  res.status(status).json({ success: false, message, ...extra });

/**
 * Centralized error-handling middleware.
 * Must be registered LAST (after all routes) with four parameters.
 *
 * Every error leaves as { success: false, message, errors? }.
 * Outside production the response also carries `stack` to speed up debugging.
 */
export function errorHandler(err, req, res, next) {
  // Once the response has started there is no room for a JSON body. Hand the
  // error to Express's default handler, which closes the connection.
  if (res.headersSent) return next(err);

  // ── Request validation (Zod, via the validate middleware) ──────────────────
  if (err instanceof RequestValidationError) {
    return fail(res, 422, err.message, { errors: err.errors });
  }

  // ── Mongoose schema validation ─────────────────────────────────────────────
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return fail(res, 422, 'Validation failed', { errors });
  }

  // ── Duplicate key (unique index) ───────────────────────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    return fail(res, 409, `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`);
  }

  // ── Malformed ObjectId ─────────────────────────────────────────────────────
  if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
    return fail(res, 400, 'Invalid resource ID format');
  }

  // ── JWT errors ─────────────────────────────────────────────────────────────
  // TokenExpiredError and NotBeforeError both extend JsonWebTokenError, so
  // matching by class (not by name) covers all three; the specific one first.
  if (err instanceof jwt.TokenExpiredError) return fail(res, 401, 'Token has expired');
  if (err instanceof jwt.JsonWebTokenError) return fail(res, 401, 'Invalid token');

  // ── Everything else: errors with an explicit status, and unexpected ones ───
  const status = resolveStatus(err);

  // Unexpected failures must be visible to whoever runs the server. The
  // client never sees the detail in production (below), so the log is the
  // only record of what went wrong.
  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }

  // A 5xx message can carry internals (driver errors with host names, file
  // paths). Show it in development; in production answer generically.
  // 4xx messages are written for the client and always shown.
  const showDetail = status < 500 || !env.isProduction;
  const message = showDetail ? err.message || 'An unexpected error occurred' : 'Internal server error';

  return fail(res, status, message, !env.isProduction && { stack: err.stack });
}
