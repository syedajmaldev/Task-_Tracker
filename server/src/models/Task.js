import mongoose from 'mongoose';
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_TITLE_MAX,
  TASK_DESCRIPTION_MAX,
  STATUS_MESSAGE,
  PRIORITY_MESSAGE,
} from '../constants/task.js';

const { Schema, model } = mongoose;

/**
 * Task document schema.
 *
 * Indexes (every query is scoped to one user first, so each starts with userId):
 *
 *   { userId: 1, status: 1, priority: 1 }
 *     Dashboard filters: owner, then status and/or priority. It also serves
 *     plain `userId` lookups, which is why userId has no index of its own.
 *
 *   { userId: 1, dueDate: 1, _id: 1 }
 *     The list sort. dueDate is not unique (many tasks share a day, and
 *     undated tasks all tie), and MongoDB gives no order guarantee between
 *     ties. Without a tiebreaker, paging through ties could repeat or skip a
 *     task. `_id` is unique, so { dueDate, _id } is a total order, and having
 *     it in the index lets MongoDB walk the index in order instead of
 *     sorting in memory. Scanning the index backwards serves the descending
 *     sort, provided both keys flip together ({ dueDate: -1, _id: -1 }).
 *
 *   { title: 'text', description: 'text' }
 *     Defined for whole-word full-text search. The list endpoint currently
 *     does substring search with a regex instead (see task.service.js), so
 *     nothing queries this index yet.
 *
 * Mongoose builds these on startup (autoIndex). On a large production
 * collection, create indexes through a migration instead.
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
      // Mirrors the Zod validator so a code path that skips the validator
      // (a script, a future endpoint) still cannot store an unbounded value.
      maxlength: [TASK_DESCRIPTION_MAX, `Description cannot exceed ${TASK_DESCRIPTION_MAX} characters`],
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
      // A task never changes hands. This backs up the controller-level rule
      // (the owner comes from the token, not the body): even a bug elsewhere
      // cannot reassign an existing task.
      immutable: true,
    },
  },
  { timestamps: true }
);

taskSchema.index({ userId: 1, status: 1, priority: 1 });
taskSchema.index({ userId: 1, dueDate: 1, _id: 1 });
taskSchema.index({ title: 'text', description: 'text' });

export const Task = model('Task', taskSchema);
