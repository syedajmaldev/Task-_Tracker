/**
 * The only module that reads process.env. Everything else imports `env`, so
 * defaults live in one place and a misspelt variable name can't hide in a
 * random controller.
 *
 * `dotenv/config` runs first (imports are evaluated in order) and loads
 * `.env` from the current working directory, which is `server/` for every
 * npm script. Variables already set in the real environment win over `.env`.
 */
import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';

export const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number.parseInt(process.env.PORT ?? '5000', 10),
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
});

// The value shipped in .env.example: fine for a local demo, never for production.
const PLACEHOLDER_SECRET = 'change_this_to_a_long_random_string_before_deploying';
const MIN_SECRET_LENGTH = 32;

/**
 * Called once by the server entry point so a bad configuration stops the
 * process at startup instead of surfacing on the first login. It is not run
 * on import on purpose: the seed script needs MONGODB_URI but no JWT secret.
 */
export function assertServerEnv() {
  const missing = [];
  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')} (see .env.example)`);
  }

  if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
    throw new Error(`PORT must be an integer between 1 and 65535 (got "${process.env.PORT}")`);
  }

  const weakSecret = env.jwtSecret === PLACEHOLDER_SECRET || env.jwtSecret.length < MIN_SECRET_LENGTH;
  if (weakSecret && env.isProduction) {
    throw new Error(`JWT_SECRET must be a random string of at least ${MIN_SECRET_LENGTH} characters in production`);
  }
  if (weakSecret) {
    console.warn('[env] JWT_SECRET is the example placeholder or very short. Fine locally, not for a deployment.');
  }
}
