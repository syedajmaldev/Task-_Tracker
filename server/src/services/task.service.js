import { Task } from '../models/Task.js';
import { TASK_STATUSES } from '../constants/task.js';
import { createError } from '../utils/httpError.js';

/** Escape regex metacharacters so user input is matched literally. */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Load a task and make sure the caller owns it.
 *
 * The task is fetched first and compared afterwards, instead of filtering by
 * { _id, userId } in a single query, so the two failures stay distinct:
 *   404  no task has that id
 *   403  the task exists but belongs to someone else (no task data is returned)
 *
 * The price is that a logged-in user who supplies a valid id can tell that
 * the task exists. Ids are not secrets, so this is an accepted trade-off for
 * clearer errors. Answering 404 in both cases would close that gap.
 *
 * `action` only shapes the 403 message ("... to update this task").
 */
async function findOwnedTask(taskId, userId, action) {
  const task = await Task.findById(taskId);
  if (!task) throw createError(404, 'Task not found');
  if (!task.userId.equals(userId)) {
    throw createError(403, `You do not have permission to ${action} this task`);
  }
  return task;
}

/**
 * Ownership comes from the token, never from the request body. Zod has
 * already stripped unknown keys, and the explicit `userId` below would win
 * over a spoofed one anyway.
 */
export const createTask = (userId, data) => Task.create({ ...data, userId });

export const getOwnedTask = (taskId, userId) => findOwnedTask(taskId, userId, 'access');

export async function updateOwnedTask(taskId, userId, changes) {
  const task = await findOwnedTask(taskId, userId, 'update');
  Object.assign(task, changes);
  // save() rather than an update query: it runs the schema validators and bumps updatedAt.
  return task.save();
}

export async function deleteOwnedTask(taskId, userId) {
  const task = await findOwnedTask(taskId, userId, 'delete');
  await task.deleteOne();
}

/**
 * List the caller's tasks with search, filters, due-date sort and pagination.
 * `query` has already been validated and defaulted by listTasksQuerySchema.
 */
export async function listTasks(userId, { search, status, priority, sortOrder, page, limit }) {
  // Scope to the caller before anything else: this is what keeps one user out
  // of another user's data.
  const filter = { userId };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  if (search) {
    // Case-insensitive substring match over title and description. The text
    // index is not used here because $text only matches whole words. The
    // input is escaped (no regex injection) and its length is capped by the
    // validator, so a crafted search cannot make the pattern expensive.
    const pattern = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  // MongoDB sorts null lowest, so undated tasks come first when ascending
  // and last when descending.
  const direction = sortOrder === 'desc' ? -1 : 1;

  // _id is the tiebreaker: many tasks share a due date (all undated ones
  // tie), and without a unique key their relative order is not guaranteed, so
  // paging could repeat or skip a task. Both keys use the same direction so
  // the { userId, dueDate, _id } index serves either order (see models/Task.js).
  const sort = { dueDate: direction, _id: direction };

  const [items, total] = await Promise.all([
    Task.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Task.countDocuments(filter),
  ]);

  // A page past the end is not an error: items is empty and totalPages tells
  // the client where the data stops (the web client falls back to the last page).
  return { items, total, page, totalPages: Math.ceil(total / limit) };
}

/**
 * Task counts per status for the caller. Every status is present, with 0
 * where there are no tasks, so the UI never has to guard a missing key.
 */
export async function countByStatus(userId) {
  const rows = await Task.aggregate([
    // $match comes first for two reasons: it narrows the pipeline to this
    // user's documents before any grouping, and it is what scopes the counts
    // to the caller. Aggregation stages skip Mongoose's casting, so userId
    // must already be an ObjectId (the authenticated user's _id is), not a string.
    { $match: { userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = Object.fromEntries(TASK_STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of rows) counts[_id] = count;
  return TASK_STATUSES.map((status) => ({ status, count: counts[status] }));
}
