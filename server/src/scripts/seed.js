/**
 * Seed script: idempotent, safe to run multiple times.
 *
 * Creates two demo users (alice and bob) with sample tasks. A user that
 * already exists is skipped entirely (no password reset, no extra tasks), so
 * re-running changes nothing.
 *
 * The demo accounts share a public, documented password. That is fine on a
 * development machine and exactly wrong for a real database, so the script
 * refuses to run when NODE_ENV=production.
 *
 * Usage:  npm run seed   (from server/)
 */

import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { hashPassword } from '../services/auth.service.js';

const SEED_USERS = [
  { name: 'Alice Demo',    email: 'alice@example.com', password: 'Password123!' },
  { name: 'Bob Demo',      email: 'bob@example.com',   password: 'Password123!' },
];

const TASK_TEMPLATES = [
  { title: 'Set up CI pipeline',              description: 'Configure GitHub Actions for lint + test', status: 'done',        priority: 'high',   daysFromNow: -3 },
  { title: 'Write API documentation',         description: 'Document all REST endpoints with examples', status: 'in-progress', priority: 'medium', daysFromNow: 2  },
  { title: 'Implement pagination',            description: 'Add page/limit to list endpoints',          status: 'done',        priority: 'high',   daysFromNow: -1 },
  { title: 'Add dark mode support',           description: 'Toggle between light and dark themes',      status: 'todo',        priority: 'low',    daysFromNow: 10 },
  { title: 'Performance audit',               description: 'Profile slow DB queries and add indexes',   status: 'todo',        priority: 'high',   daysFromNow: 5  },
  { title: 'User acceptance testing',         description: 'Coordinate UAT session with stakeholders',  status: 'in-progress', priority: 'medium', daysFromNow: 7  },
  { title: 'Migrate to TypeScript',           description: 'Incremental TS migration starting with models', status: 'todo',   priority: 'low',    daysFromNow: 30 },
  { title: 'Fix mobile nav overflow bug',     description: 'Hamburger menu clips on small screens',     status: 'todo',        priority: 'medium', daysFromNow: 1  },
];

/**
 * A due date n days from today, as date-only data: midnight UTC, the same
 * shape the API stores for a date typed into the form ("2031-05-20"). It is
 * built from the local calendar date, so "tomorrow" means tomorrow for the
 * person running the seed.
 */
function dueDateInDays(n) {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + n));
}

async function seed() {
  if (env.isProduction) {
    throw new Error('Refusing to seed: NODE_ENV is "production" and the demo accounts use a public password');
  }

  await connectDB();

  for (const { password, ...profile } of SEED_USERS) {
    if (await User.exists({ email: profile.email })) {
      console.log(`[seed] User ${profile.email} already exists - skipping`);
      continue;
    }

    const user = await User.create({ ...profile, password: await hashPassword(password) });
    console.log(`[seed] Created user: ${user.email}`);

    const tasks = TASK_TEMPLATES.map(({ daysFromNow, ...task }) => ({
      ...task,
      userId: user._id,
      dueDate: dueDateInDays(daysFromNow),
    }));
    await Task.insertMany(tasks);
    console.log(`[seed]   Inserted ${tasks.length} tasks for ${user.email}`);
  }

  console.log('[seed] Done');
}

try {
  await seed();
} catch (err) {
  console.error('[seed] Error:', err.message);
  process.exitCode = 1;
} finally {
  // Always release the connection so the process can exit on its own.
  await mongoose.disconnect();
}
