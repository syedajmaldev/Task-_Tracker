import { z } from 'zod';

// bcrypt only uses the first 72 bytes of a password and silently ignores the
// rest, so two long passwords that share a 72-byte prefix would unlock the
// same account. Refuse them at registration instead of truncating quietly.
// Bytes, not characters: one non-ASCII character can take up to 4 bytes.
const BCRYPT_MAX_BYTES = 72;

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),

  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .refine(
      (value) => Buffer.byteLength(value, 'utf8') <= BCRYPT_MAX_BYTES,
      `Password is too long (maximum ${BCRYPT_MAX_BYTES} bytes)`
    ),
});

// Login accepts any non-empty password on purpose: it only compares against
// the stored hash, and a stricter rule here could lock out an existing user.
export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});
