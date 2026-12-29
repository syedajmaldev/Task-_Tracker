import api from './axios';
import type { ApiResponse, PaginatedTasks, Task, StatusStat, TaskFilters } from '../types';

export type CreateTaskPayload = {
  title: string;
  description?: string;
  status?: Task['status'];
  priority?: Task['priority'];
  dueDate?: string | null;
};

export type UpdateTaskPayload = Partial<CreateTaskPayload>;

export const tasksApi = {
  list: (filters: Partial<TaskFilters>, signal?: AbortSignal) =>
    api.get<ApiResponse<PaginatedTasks>>('/tasks', { params: filters, signal }),

  stats: (signal?: AbortSignal) =>
    api.get<ApiResponse<StatusStat[]>>('/tasks/stats/by-status', { signal }),

  getById: (id: string) =>
    api.get<ApiResponse<Task>>(`/tasks/${id}`),

  create: (payload: CreateTaskPayload) =>
    api.post<ApiResponse<Task>>('/tasks', payload),

  update: (id: string, payload: UpdateTaskPayload) =>
    api.patch<ApiResponse<Task>>(`/tasks/${id}`, payload),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/tasks/${id}`),
};
