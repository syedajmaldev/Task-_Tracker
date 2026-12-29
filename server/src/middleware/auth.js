import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { createError } from '../utils/httpError.js';

/**
 * Verifies the Bearer JWT in the Authorization header.
 * Attaches the full user document (minus password) to req.user.
 */
export async function protect(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(createError(401, 'No token provided'));
  }

  const token = header.split(' ')[1];
  const payload = jwt.verify(token, env.jwtSecret); // throws JsonWebTokenError / TokenExpiredError

  const user = await User.findById(payload.sub).select('-password');
  if (!user) {
    return next(createError(401, 'User no longer exists'));
  }

  req.user = user;
  return next();
}
