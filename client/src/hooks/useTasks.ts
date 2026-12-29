import { useState, useCallback, useRef } from 'react';
import { tasksApi } from '../api/tasks';
import type { Task, PaginatedTasks, StatusStat, TaskFilters } from '../types';

interface TasksState {
  data: PaginatedTasks | null;
  stats: StatusStat[];
  loading: boolean;
  error: string | null;
}

const DEFAULT_FILTERS: TaskFilters = {
  search: '',
  status: '',
  priority: '',
  sortOrder: 'asc',
  page: 1,
  limit: 10,
};

export function useTasks() {
  const [state, setState] = useState<TasksState>({
    data: null,
    stats: [],
    loading: false,
    error: null,
  });
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);

  // Prevent stale fetch from overwriting a newer one
  const abortRef = useRef<AbortController | null>(null);

  const fetchTasks = useCallback(async (overrides?: Partial<TaskFilters>) => {
    const active = { ...filters, ...overrides };
    setFilters(active);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      // Strip empty-string filter values so the server ignores them
      const params = Object.fromEntries(
        Object.entries(active).filter(([, v]) => v !== '')
      );
      // The signal makes a superseded request reject with CanceledError
      // (handled below) instead of overwriting newer results when it lands late.
      const [taskRes, statsRes] = await Promise.all([
        tasksApi.list(params as Partial<TaskFilters>, controller.signal),
        tasksApi.stats(controller.signal),
      ]);
      setState({
        data: taskRes.data.data,
        stats: statsRes.data.data,
        loading: false,
        error: null,
      });
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'CanceledError') return;
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? 'Failed to load tasks';
      setState((s) => ({ ...s, loading: false, error: message }));
    }
  }, [filters]);

  const createTask = useCallback(async (payload: Parameters<typeof tasksApi.create>[0]) => {
    const res = await tasksApi.create(payload);
    return res.data.data as Task;
  }, []);

  const updateTask = useCallback(async (id: string, payload: Parameters<typeof tasksApi.update>[1]) => {
    const res = await tasksApi.update(id, payload);
    return res.data.data as Task;
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    await tasksApi.delete(id);
  }, []);

  return {
    ...state,
    filters,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
  };
}
