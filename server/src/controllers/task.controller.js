import * as taskService from '../services/task.service.js';

// Controllers only translate HTTP to and from the service layer. Everything
// they receive has already been validated by the validate() middleware, and
// every route here sits behind protect(), so req.user is always set.

/**
 * POST /api/tasks
 * Create a new task owned by the authenticated user.
 */
export async function createTask(req, res) {
  const task = await taskService.createTask(req.user._id, req.body);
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
  const data = await taskService.listTasks(req.user._id, req.query);
  return res.status(200).json({ success: true, data });
}

/**
 * GET /api/tasks/stats/by-status
 * Aggregation: task counts per status for the authenticated user.
 */
export async function getStatsByStatus(req, res) {
  const data = await taskService.countByStatus(req.user._id);
  return res.status(200).json({ success: true, data });
}

/**
 * GET /api/tasks/:id
 * Fetch a single task. 404 if it doesn't exist, 403 if it belongs to
 * another user (see findOwnedTask for why the two are kept distinct).
 */
export async function getTaskById(req, res) {
  const task = await taskService.getOwnedTask(req.params.id, req.user._id);
  return res.status(200).json({ success: true, data: task });
}

/**
 * PATCH /api/tasks/:id
 * Partial update of a task. Enforces ownership.
 */
export async function updateTask(req, res) {
  const task = await taskService.updateOwnedTask(req.params.id, req.user._id, req.body);
  return res.status(200).json({ success: true, data: task });
}

/**
 * DELETE /api/tasks/:id
 * Delete a task. Enforces ownership.
 */
export async function deleteTask(req, res) {
  await taskService.deleteOwnedTask(req.params.id, req.user._id);
  return res.status(200).json({ success: true, message: 'Task deleted successfully' });
}
