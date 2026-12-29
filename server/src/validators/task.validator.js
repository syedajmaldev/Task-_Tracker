import { z } from 'zod';
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_TITLE_MAX,
  TASK_DESCRIPTION_MAX,
  TASK_SEARCH_MAX,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  STATUS_MESSAGE,
  PRIORITY_MESSAGE,
} from '../constants/task.js';

const SORT_VALUES = ['asc', 'desc'];

// ── Shared field definitions ───────────────────────────────────────────────

/** `params` carries `required_error` for create, where a missing title needs its own message. */
const titleField = (params) =>
  z
    .string(params)
    .trim()
    .min(1, 'Title cannot be empty')
    .max(TASK_TITLE_MAX, `Title cannot exceed ${TASK_TITLE_MAX} characters`);

const descriptionField = z
  .string()
  .trim()
  .max(TASK_DESCRIPTION_MAX, `Description cannot exceed ${TASK_DESCRIPTION_MAX} characters`);

const statusField = z.enum(TASK_STATUSES, { errorMap: () => ({ message: STATUS_MESSAGE }) });
const priorityField = z.enum(TASK_PRIORITIES, { errorMap: () => ({ message: PRIORITY_MESSAGE }) });

// Accept an ISO string or a date-only string; coerce to Date
const dueDateField = z.coerce.date().nullable();

// ── Create ─────────────────────────────────────────────────────────────────

export const createTaskSchema = z.object({
  title: titleField({ required_error: 'Title is required' }),
  description: descriptionField.optional().default(''),
  status: statusField.optional().default('todo'),
  priority: priorityField.optional().default('medium'),
  dueDate: dueDateField.optional().default(null),
});

// ── Partial update (all fields optional) ──────────────────────────────────

export const updateTaskSchema = z.object({
  title: titleField().optional(),
  description: descriptionField.optional(),
  status: statusField.optional(),
  priority: priorityField.optional(),
  dueDate: dueDateField.optional(),
}).refine(
  // An empty PATCH is almost certainly a client bug; say so instead of "succeeding".
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

// ── List query params ──────────────────────────────────────────────────────

export const listTasksQuerySchema = z.object({
  search: z.string().trim().max(TASK_SEARCH_MAX).optional(),

  status: z.enum(TASK_STATUSES, {
    errorMap: () => ({ message: 'Invalid status filter' }),
  }).optional(),

  priority: z.enum(TASK_PRIORITIES, {
    errorMap: () => ({ message: 'Invalid priority filter' }),
  }).optional(),

  sortOrder: z.enum(SORT_VALUES, {
    errorMap: () => ({ message: 'sortOrder must be asc or desc' }),
  }).optional().default('asc'),

  page: z.coerce.number().int().min(1, 'Page must be >= 1').optional().default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE, `Limit cannot exceed ${MAX_PAGE_SIZE}`).optional().default(DEFAULT_PAGE_SIZE),
});

// ── Param validators ───────────────────────────────────────────────────────

// Exactly 24 hex characters. mongoose.isValidObjectId is looser (it also
// accepts any 12-character string), which would let junk reach the query.
export const mongoIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid task ID'),
});
