import { useState, useCallback, useEffect, useRef } from 'react';
import { tasksApi, type CreateTaskPayload, type UpdateTaskPayload } from '../api/tasks';
import { getApiErrorMessage, isRequestCanceled } from '../api/errors';
import type { PaginatedTasks, StatusStat, Task, TaskFilters } from '../types';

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

/** Query-string params: leave out the empty-string "no filter" values so the server ignores them. */
function toParams(filters: TaskFilters): Partial<TaskFilters> {
  const params: Partial<TaskFilters> = {
    sortOrder: filters.sortOrder,
    page: filters.page,
    limit: filters.limit,
  };
  if (filters.search) params.search = filters.search;
  if (filters.status) params.status = filters.status;
  if (filters.priority) params.priority = filters.priority;
  return params;
}

export function useTasks() {
  // Starts in the loading state: the page fetches as soon as it mounts, so
  // the first paint shows "Loading..." instead of a one-frame empty page.
  const [state, setState] = useState<TasksState>({
    data: null,
    stats: [],
    loading: true,
    error: null,
  });
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);

  // fetchTasks needs the CURRENT filters but must keep one identity for the
  // life of the component, so the page can list it as an effect dependency
  // and fetch exactly once on mount. Reading the filters through a ref gives
  // it the latest value without making it depend on `filters`.
  const filtersRef = useRef(filters);

  // The request in flight, so a newer one can cancel it.
  const abortRef = useRef<AbortController | null>(null);

  const fetchTasks = useCallback(async (overrides?: Partial<TaskFilters>) => {
    const active: TaskFilters = { ...filtersRef.current, ...overrides };
    filtersRef.current = active;
    setFilters(active);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      // The signal makes a superseded request reject with a cancellation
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
        const clamped: TaskFilters = { ...active, page: totalPages };
        filtersRef.current = clamped;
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
  }, []);

  // Cancel whatever is still in flight when the page goes away (sign-out,
  // navigation), so a late response cannot touch state that no longer exists.
  useEffect(() => () => abortRef.current?.abort(), []);

  const createTask = useCallback(
    async (payload: CreateTaskPayload): Promise<Task> => (await tasksApi.create(payload)).data.data,
    []
  );

  const updateTask = useCallback(
    async (id: string, payload: UpdateTaskPayload): Promise<Task> => (await tasksApi.update(id, payload)).data.data,
    []
  );

  const deleteTask = useCallback(async (id: string): Promise<void> => {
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
