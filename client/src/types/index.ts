import type { TaskStatus, TaskPriority } from '../constants/task';

export interface User {
  id: string;
  name: string;
  email: string;
}

// Defined next to their label maps in constants/task.ts; re-exported so the
// rest of the app keeps importing every type from '../types'.
export type { TaskStatus, TaskPriority };

export interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedTasks {
  items: Task[];
  total: number;
  page: number;
  totalPages: number;
}

export interface StatusStat {
  status: TaskStatus;
  count: number;
}

export interface TaskFilters {
  search: string;
  status: TaskStatus | '';
  priority: TaskPriority | '';
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/** One failed field in a validation error response. */
export interface ApiFieldError {
  field: string;
  message: string;
}

/** Body of every error response: { success: false, message, errors? }. */
export interface ApiErrorBody {
  success: false;
  message: string;
  errors?: ApiFieldError[];
}

export interface AuthResponse {
  token: string;
  user: User;
}
