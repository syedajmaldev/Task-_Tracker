import mongoose from 'mongoose';
import { Task } from '../models/Task.js';
import { createError } from '../middleware/errorHandler.js';

// ── Helpers ────────────────────────────────────────────────────────────────

/** Escape regex metacharacters to safely use user input in a regex. */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ── Controllers ────────────────────────────────────────────────────────────

/**
 * POST /api/tasks
 * Create a new task owned by the authenticated user.
 */
export async function createTask(req, res) {
  const task = await Task.create({ ...req.body, userId: req.user._id });
  return res.status(201).json({ success: true, data: task });
}

/**
 * GET /api/tasks
 * List tasks with search, filter, sort, and pagination.
 *
 * Query params (validated by listTasksQuerySchema):
 *   search, status, priority, sortOrder, page, limit
 */
export async function getTasks(req, res) {
  const { search, status, priority, sortOrder, page, limit } = req.query;

  // Always scope to the authenticated user first
  const filter = { userId: req.user._id };

  if (status)   filter.status   = status;
  if (priority) filter.priority = priority;

  if (search) {
    // Case-insensitive regex with escaped input (safe from ReDoS due to trim + max length)
    const escaped = escapeRegex(search);
    filter.$or = [
      { title:       { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }

  const sort  = { dueDate: sortOrder === 'desc' ? -1 : 1 };
  const skip  = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Task.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Task.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    },
  });
}

/**
 * GET /api/tasks/stats/by-status
 * Aggregation: task counts per status for the authenticated user.
 */
export async function getStatsByStatus(req, res) {
  const stats = await Task.aggregate([
    // ① Scope to owner first so the aggregation only touches their documents
    { $match: { userId: new mongoose.Types.ObjectId(req.user._id) } },
    // ② Group and count per status
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);

  // Normalise: include statuses with 0 count so the UI doesn't have to guard
  const statusMap = { todo: 0, 'in-progress': 0, done: 0 };
  for (const { status, count } of stats) {
    statusMap[status] = count;
  }
  const data = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

  return res.status(200).json({ success: true, data });
}

/**
 * GET /api/tasks/:id
 * Fetch a single task.  Returns 404 if the task doesn't exist,
 * 403 if it belongs to a different user (never leaks that it exists).
 */
export async function getTaskById(req, res) {
  const task = await Task.findById(req.params.id).lean();
  if (!task) throw createError(404, 'Task not found');
  if (task.userId.toString() !== req.user._id.toString()) {
    throw createError(403, 'You do not have permission to access this task');
  }
  return res.status(200).json({ success: true, data: task });
}

/**
 * PATCH /api/tasks/:id
 * Partial update of a task.  Enforces ownership.
 */
export async function updateTask(req, res) {
  const task = await Task.findById(req.params.id);
  if (!task) throw createError(404, 'Task not found');
  if (task.userId.toString() !== req.user._id.toString()) {
    throw createError(403, 'You do not have permission to update this task');
  }

  Object.assign(task, req.body);
  await task.save(); // triggers Mongoose validators

  return res.status(200).json({ success: true, data: task });
}

/**
 * DELETE /api/tasks/:id
 * Delete a task.  Enforces ownership.
 */
export async function deleteTask(req, res) {
  const task = await Task.findById(req.params.id);
  if (!task) throw createError(404, 'Task not found');
  if (task.userId.toString() !== req.user._id.toString()) {
    throw createError(403, 'You do not have permission to delete this task');
  }

  await task.deleteOne();
  return res.status(200).json({ success: true, message: 'Task deleted successfully' });
}
