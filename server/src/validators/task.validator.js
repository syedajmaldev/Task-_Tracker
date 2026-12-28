import { z } from 'zod';

const STATUS_VALUES = ['todo', 'in-progress', 'done'];
const PRIORITY_VALUES = ['low', 'medium', 'high'];
const SORT_VALUES = ['asc', 'desc'];

// ── Create / full-update ───────────────────────────────────────────────────

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title cannot be empty')
    .max(200, 'Title cannot exceed 200 characters'),

  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),

  status: z.enum(STATUS_VALUES, {
    errorMap: () => ({ message: 'Status must be todo, in-progress, or done' }),
  }).optional().default('todo'),

  priority: z.enum(PRIORITY_VALUES, {
    errorMap: () => ({ message: 'Priority must be low, medium, or high' }),
  }).optional().default('medium'),

  // Accept ISO string or Date; coerce to Date
  dueDate: z.coerce.date().nullable().optional().default(null),
});

// ── Partial update (all fields optional) ──────────────────────────────────

export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title cannot be empty')
    .max(200, 'Title cannot exceed 200 characters')
    .optional(),

  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional(),

  status: z.enum(STATUS_VALUES, {
    errorMap: () => ({ message: 'Status must be todo, in-progress, or done' }),
  }).optional(),

  priority: z.enum(PRIORITY_VALUES, {
    errorMap: () => ({ message: 'Priority must be low, medium, or high' }),
  }).optional(),

  dueDate: z.coerce.date().nullable().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

// ── List query params ──────────────────────────────────────────────────────

export const listTasksQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),

  status: z.enum(STATUS_VALUES, {
    errorMap: () => ({ message: 'Invalid status filter' }),
  }).optional(),

  priority: z.enum(PRIORITY_VALUES, {
    errorMap: () => ({ message: 'Invalid priority filter' }),
  }).optional(),

  sortOrder: z.enum(SORT_VALUES, {
    errorMap: () => ({ message: 'sortOrder must be asc or desc' }),
  }).optional().default('asc'),

  page: z.coerce.number().int().min(1, 'Page must be >= 1').optional().default(1),
  limit: z.coerce.number().int().min(1).max(100, 'Limit cannot exceed 100').optional().default(10),
});

// ── Param validators ───────────────────────────────────────────────────────

export const mongoIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid task ID'),
});
