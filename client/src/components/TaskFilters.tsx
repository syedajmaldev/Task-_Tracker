import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  STATUS_LABELS,
  PRIORITY_LABELS,
  isTaskStatus,
  isTaskPriority,
} from '../constants/task';
import type { TaskFilters } from '../types';

interface Props {
  filters: TaskFilters;
  /** Reports only the field that changed; the page decides what else (e.g. paging) resets. */
  onChange: (overrides: Partial<TaskFilters>) => void;
}

/** How long typing must pause before the search is sent. */
const SEARCH_DEBOUNCE_MS = 300;

/**
 * The controls are deliberately never disabled while a request is running.
 * Disabling a focused input blurs it, and everything typed after the first
 * character was lost. Changing a filter mid-request is safe because
 * useTasks cancels the superseded request.
 */
export default function TaskFiltersBar({ filters, onChange }: Props) {
  // The box shows what the user has typed right now; the page is told only
  // after a pause, so typing "task 07" sends one request, not seven.
  const [searchText, setSearchText] = useState(filters.search);
  const debouncedSearch = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS);

  // The last search value this component reported (or adopted) from the
  // page. It tells our own echo apart from a change made elsewhere.
  const reported = useRef(filters.search);

  // onChange is a new function on every render. Reading it through a ref
  // keeps the reporting effect below from re-running (and restarting the
  // debounce) each time the page re-renders.
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; });

  // Pause elapsed: report the typed text, unless the page already has it.
  useEffect(() => {
    if (debouncedSearch !== reported.current) {
      reported.current = debouncedSearch;
      onChangeRef.current({ search: debouncedSearch });
    }
  }, [debouncedSearch]);

  // The search changed somewhere else (the "Clear filters" button): show it.
  // The page echoes our own reports back as well; those are skipped, or a
  // character typed while the request was running would be overwritten.
  useEffect(() => {
    if (filters.search !== reported.current) {
      reported.current = filters.search;
      setSearchText(filters.search);
    }
  }, [filters.search]);

  // A <select> reports a plain string. Each handler checks it against the
  // allowed values before it reaches state, instead of asserting a type.
  const onSearch = (e: ChangeEvent<HTMLInputElement>) => setSearchText(e.target.value);

  const onStatus = (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target;
    if (value === '' || isTaskStatus(value)) onChange({ status: value });
  };

  const onPriority = (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target;
    if (value === '' || isTaskPriority(value)) onChange({ priority: value });
  };

  const onSortOrder = (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target;
    if (value === 'asc' || value === 'desc') onChange({ sortOrder: value });
  };

  return (
    <div className="filters-bar" role="search" aria-label="Task filters">
      <input
        name="search"
        type="search"
        placeholder="Search tasks…"
        value={searchText}
        onChange={onSearch}
        aria-label="Search tasks"
        className="filter-input filter-search"
      />

      <select
        name="status"
        value={filters.status}
        onChange={onStatus}
        aria-label="Filter by status"
        className="filter-input filter-select"
      >
        <option value="">All statuses</option>
        {TASK_STATUSES.map((status) => (
          <option key={status} value={status}>{STATUS_LABELS[status]}</option>
        ))}
      </select>

      <select
        name="priority"
        value={filters.priority}
        onChange={onPriority}
        aria-label="Filter by priority"
        className="filter-input filter-select"
      >
        <option value="">All priorities</option>
        {TASK_PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>
        ))}
      </select>

      <select
        name="sortOrder"
        value={filters.sortOrder}
        onChange={onSortOrder}
        aria-label="Sort by due date"
        className="filter-input filter-select"
      >
        <option value="asc">Due date ↑</option>
        <option value="desc">Due date ↓</option>
      </select>
    </div>
  );
}
