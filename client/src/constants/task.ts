/**
 * Task vocabulary shared by the types, the filter bar, the form and the
 * display components. The values mirror server/src/constants/task.js.
 *
 * The label maps are Record<TaskStatus, ...> / Record<TaskPriority, ...>, so
 * adding a value to the lists above without labelling it is a compile error
 * instead of a blank badge at runtime.
 */
export const TASK_STATUSES = ['todo', 'in-progress', 'done'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  done: 'Done',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

// Field limits. The server enforces them (server/src/constants/task.js); the
// form repeats the check so an over-long value is reported before a request.
export const TASK_TITLE_MAX = 200;
export const TASK_DESCRIPTION_MAX = 2000;

// Type guards: turn the plain string a <select> reports into the union type
// by checking it, instead of asserting it with `as`.
export const isTaskStatus = (value: string): value is TaskStatus =>
  (TASK_STATUSES as readonly string[]).includes(value);

export const isTaskPriority = (value: string): value is TaskPriority =>
  (TASK_PRIORITIES as readonly string[]).includes(value);
