/**
 * Single source of truth for task vocabulary and limits. The Mongoose model,
 * the Zod validators, the stats aggregation and the seed script all import
 * these, so adding a status or changing a limit is a one-line edit instead of
 * a hunt through several files that can drift apart.
 */
export const TASK_STATUSES = ['todo', 'in-progress', 'done'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];

export const TASK_TITLE_MAX = 200;
export const TASK_DESCRIPTION_MAX = 2000;
export const TASK_SEARCH_MAX = 200;

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const MAX_PAGE = 10_000;

// "todo, in-progress, or done": derived from the lists above so the wording
// can never disagree with the values that are actually accepted.
const orList = (values) => `${values.slice(0, -1).join(', ')}, or ${values.at(-1)}`;
export const STATUS_MESSAGE = `Status must be ${orList(TASK_STATUSES)}`;
export const PRIORITY_MESSAGE = `Priority must be ${orList(TASK_PRIORITIES)}`;
