export interface User {
  id: string;
  name: string;
  email: string;
}

export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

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
