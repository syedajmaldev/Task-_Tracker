import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import {
  createTaskSchema,
  updateTaskSchema,
  listTasksQuerySchema,
  mongoIdParamSchema,
} from '../validators/task.validator.js';
import {
  createTask,
  getTasks,
  getStatsByStatus,
  getTaskById,
  updateTask,
  deleteTask,
} from '../controllers/task.controller.js';

const router = Router();

// All task routes require authentication
router.use(protect);

// Aggregation — must be before /:id to avoid "stats" being treated as an ObjectId
router.get('/stats/by-status', getStatsByStatus);

router.get('/',    validate(listTasksQuerySchema, 'query'), getTasks);
router.post('/',   validate(createTaskSchema),              createTask);
router.get('/:id', validate(mongoIdParamSchema, 'params'), getTaskById);

router.patch(
  '/:id',
  validate(mongoIdParamSchema, 'params'),
  validate(updateTaskSchema),
  updateTask
);

router.delete(
  '/:id',
  validate(mongoIdParamSchema, 'params'),
  deleteTask
);

export default router;
