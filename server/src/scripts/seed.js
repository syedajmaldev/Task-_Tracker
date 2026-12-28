/**
 * Seed script — idempotent, safe to run multiple times.
 *
 * Creates two users (alice & bob) with sample tasks.
 * Never overwrites existing users; skips if they already exist.
 *
 * Usage:  npm run seed   (from server/)
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';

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

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  await mongoose.connect(uri);
  console.log('[seed] Connected to MongoDB');

  for (const userData of SEED_USERS) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) {
      console.log(`[seed] User ${userData.email} already exists — skipping`);
      continue;
    }

    const hash = await bcrypt.hash(userData.password, 12);
    const user = await User.create({ ...userData, password: hash });
    console.log(`[seed] Created user: ${user.email}`);

    // Assign tasks to this user
    const tasks = TASK_TEMPLATES.map((t) => ({
      ...t,
      userId: user._id,
      dueDate: daysFromNow(t.daysFromNow),
    }));

    await Task.insertMany(tasks);
    console.log(`[seed]   Inserted ${tasks.length} tasks for ${user.email}`);
  }

  console.log('[seed] Done ✓');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[seed] Error:', err.message);
  process.exit(1);
});
