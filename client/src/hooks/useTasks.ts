import { useState, useCallback, useRef } from 'react';
import { tasksApi } from '../api/tasks';
import { getApiErrorMessage, isRequestCanceled } from '../api/errors';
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

// Strip empty-string filter values so the server ignores them
function toParams(filters: TaskFilters): Partial<TaskFilters> {
  return Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== '')
  ) as Partial<TaskFilters>;
}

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
      // The signal makes a superseded request reject with CanceledError
      // (handled below) instead of overwriting newer results when it lands late.
      const [firstRes, statsRes] = await Promise.all([
        tasksApi.list(toParams(active), controller.signal),
        tasksApi.stats(controller.signal),
      ]);
      let taskRes = firstRes;

      // The requested page can disappear (its last task was deleted, or edited
      // out of the active filter). Fall back to the new last page instead of
      // showing an empty list while matching tasks still exist.
      const { items, total, totalPages } = taskRes.data.data;
      if (items.length === 0 && total > 0 && active.page > totalPages) {
        const clamped = { ...active, page: totalPages };
        setFilters(clamped);
        taskRes = await tasksApi.list(toParams(clamped), controller.signal);
      }

      setState({
        data: taskRes.data.data,
        stats: statsRes.data.data,
        loading: false,
        error: null,
      });
    } catch (err: unknown) {
      // A superseded request was aborted on purpose; the newer one owns the state.
      if (isRequestCanceled(err)) return;
      setState((s) => ({ ...s, loading: false, error: getApiErrorMessage(err, 'Failed to load tasks') }));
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
