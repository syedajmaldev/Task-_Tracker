import { type ChangeEvent, useCallback } from 'react';
import type { TaskFilters } from '../types';

interface Props {
  filters: TaskFilters;
  onChange: (overrides: Partial<TaskFilters>) => void;
  disabled?: boolean;
}

export default function TaskFiltersBar({ filters, onChange, disabled }: Props) {
  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      onChange({ [e.target.name]: e.target.value, page: 1 });
    },
    [onChange]
  );

  return (
    <div className="filters-bar" role="search" aria-label="Task filters">
      <input
        name="search"
        type="search"
        placeholder="Search tasks…"
        value={filters.search}
        onChange={handleChange}
        disabled={disabled}
        aria-label="Search tasks"
        className="filter-input filter-search"
      />

      <select
        name="status"
        value={filters.status}
        onChange={handleChange}
        disabled={disabled}
        aria-label="Filter by status"
        className="filter-input filter-select"
      >
        <option value="">All statuses</option>
        <option value="todo">To Do</option>
        <option value="in-progress">In Progress</option>
        <option value="done">Done</option>
      </select>

      <select
        name="priority"
        value={filters.priority}
        onChange={handleChange}
        disabled={disabled}
        aria-label="Filter by priority"
        className="filter-input filter-select"
      >
        <option value="">All priorities</option>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>

      <select
        name="sortOrder"
        value={filters.sortOrder}
        onChange={handleChange}
        disabled={disabled}
        aria-label="Sort by due date"
        className="filter-input filter-select"
      >
        <option value="asc">Due date ↑</option>
        <option value="desc">Due date ↓</option>
      </select>
    </div>
  );
}
