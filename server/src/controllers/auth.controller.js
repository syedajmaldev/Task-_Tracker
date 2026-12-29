import { registerUser, loginUser, toPublicUser } from '../services/auth.service.js';

/**
 * POST /api/auth/register
 * Body: { name, email, password }
 */
export async function register(req, res) {
  const data = await registerUser(req.body);
  return res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data,
  });
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
export async function login(req, res) {
  const data = await loginUser(req.body);
  return res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data,
  });
}

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: toPublicUser(req.user) },
  });
}
