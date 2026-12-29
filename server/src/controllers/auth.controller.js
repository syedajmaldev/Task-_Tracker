import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { createError } from '../middleware/errorHandler.js';

/** Sign a JWT scoped to userId */
function signToken(userId) {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * POST /api/auth/register
 * Body: { name, email, password }
 */
export async function register(req, res) {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw createError(409, 'An account with this email already exists');
  }

  const hash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hash });

  const token = signToken(user._id);

  return res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: {
      token,
      user: { id: user._id, name: user.name, email: user.email },
    },
  });
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
export async function login(req, res) {
  const { email, password } = req.body;

  // Explicitly select password back (schema has select:false)
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    // Constant-time-ish: still hash even on miss to prevent timing attacks
    await bcrypt.hash(password, 12);
    throw createError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw createError(401, 'Invalid email or password');
  }

  const token = signToken(user._id);

  return res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: {
      token,
      user: { id: user._id, name: user.name, email: user.email },
    },
  });
}

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: { id: req.user._id, name: req.user.name, email: req.user.email },
    },
  });
}
