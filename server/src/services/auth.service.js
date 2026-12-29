import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { createError } from '../utils/httpError.js';

// 12 rounds is roughly 250 ms per hash on current hardware: slow enough to
// make offline guessing expensive, fast enough for an interactive login.
const BCRYPT_ROUNDS = 12;

// Accept exactly the algorithm we issue. Without an `algorithms` list,
// jsonwebtoken accepts HS256, HS384 and HS512 for a string secret, which is
// more than this server ever signs, and the library's own advice is to always
// pin it (it also keeps a future move to asymmetric keys from opening an
// algorithm-confusion hole).
const JWT_ALGORITHM = 'HS256';

export const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);

/** Sign a JWT whose subject is the user's id. */
export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * Verify a JWT and return its payload. Throws JsonWebTokenError or
 * TokenExpiredError, which the central error handler maps to 401.
 */
export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: [JWT_ALGORITHM] });
}

/** The user shape clients receive: never the password hash. */
export function toPublicUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

export async function registerUser({ name, email, password }) {
  // A cheap early answer for the common case. The unique index on email is
  // the real guarantee: two simultaneous registrations still end in a 409
  // through the duplicate-key branch of the error handler.
  if (await User.exists({ email })) {
    throw createError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password: await hashPassword(password) });
  return { token: signToken(user._id), user: toPublicUser(user) };
}

export async function loginUser({ email, password }) {
  // The schema marks `password` select:false, so it must be asked for explicitly.
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    // Pay the same bcrypt cost as a real check, so response time does not
    // reveal which email addresses are registered.
    await hashPassword(password);
    throw createError(401, 'Invalid email or password');
  }

  if (!(await bcrypt.compare(password, user.password))) {
    // Same message as an unknown email on purpose: no user enumeration.
    throw createError(401, 'Invalid email or password');
  }

  return { token: signToken(user._id), user: toPublicUser(user) };
}
