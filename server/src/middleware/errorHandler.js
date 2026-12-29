import mongoose from 'mongoose';
import { env } from '../config/env.js';

/**
 * Centralized error-handling middleware.
 * Must be registered LAST (after all routes) with four parameters.
 *
 * Shape returned to clients:
 *   { success: false, message: "...", errors?: [...] }
 *
 * Stack traces are suppressed in production.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const isDev = !env.isProduction;

  // ── Mongoose validation error ──────────────────────────────────────────────
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  // ── Mongoose duplicate key ─────────────────────────────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    return res.status(409).json({
      success: false,
      message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
    });
  }

  // ── Mongoose bad ObjectId ──────────────────────────────────────────────────
  if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
    return res.status(400).json({
      success: false,
      message: 'Invalid resource ID format',
    });
  }

  // ── Zod validation (surfaced via validate middleware) ──────────────────────
  if (err.name === 'ZodValidationError') {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors,
    });
  }

  // ── JWT errors ─────────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Token has expired' });
  }

  // ── Application errors with explicit status ────────────────────────────────
  const status = err.statusCode ?? err.status ?? 500;
  return res.status(status).json({
    success: false,
    message: err.message || 'An unexpected error occurred',
    ...(isDev && { stack: err.stack }),
  });
}

/**
 * Factory — throw an error with a specific HTTP status code.
 * Usage: throw createError(404, 'Task not found')
 */
export function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}
