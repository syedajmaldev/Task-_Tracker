import mongoose from 'mongoose';
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_TITLE_MAX,
  STATUS_MESSAGE,
  PRIORITY_MESSAGE,
} from '../constants/task.js';

const { Schema, model } = mongoose;

/**
 * Task document schema.
 *
 * Index rationale:
 *   { userId: 1, status: 1, priority: 1 }
 *     — The dashboard's default view filters by owner then slices by status +
 *       priority. A single compound index covers all three and lets MongoDB
 *       satisfy the query without scanning the whole collection.
 *
 *   { userId: 1, dueDate: 1 }
 *     — Sorted-by-due-date listing for a specific user is a frequent access
 *       pattern; this lets the sort happen in-index with no memory sort step.
 *
 *   Text index on title + description
 *     — Supports case-insensitive full-text search via $text without a
 *       collection scan.
 */
const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [TASK_TITLE_MAX, `Title cannot exceed ${TASK_TITLE_MAX} characters`],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: STATUS_MESSAGE,
      },
      default: 'todo',
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: PRIORITY_MESSAGE,
      },
      default: 'medium',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
      index: true,
    },
  },
  { timestamps: true }
);

// Compound index — dashboard filter + sort by owner/status/priority
taskSchema.index({ userId: 1, status: 1, priority: 1 });

// Compound index — sorted-by-due-date listing per user (in-index sort)
taskSchema.index({ userId: 1, dueDate: 1 });

// Text index — full-text search on title and description
taskSchema.index({ title: 'text', description: 'text' });

export const Task = model('Task', taskSchema);
