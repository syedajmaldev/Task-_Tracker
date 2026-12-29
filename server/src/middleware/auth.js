import { User } from '../models/User.js';
import { verifyToken } from '../services/auth.service.js';
import { createError } from '../utils/httpError.js';

/**
 * Verifies the Bearer JWT in the Authorization header and attaches the
 * user document to req.user. The password hash is never loaded: the schema
 * marks it select:false.
 */
export async function protect(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(createError(401, 'No token provided'));
  }

  // Throws JsonWebTokenError / TokenExpiredError. Express 5 forwards a
  // rejected promise from an async middleware to the error handler, which
  // answers 401, so there is deliberately no try/catch here.
  const payload = verifyToken(header.slice('Bearer '.length));

  const user = await User.findById(payload.sub);
  if (!user) {
    return next(createError(401, 'User no longer exists'));
  }

  req.user = user;
  return next();
}
