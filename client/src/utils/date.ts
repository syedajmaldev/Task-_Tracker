import type { TaskStatus } from '../types';

/**
 * A due date is a calendar day, not a moment. The date picker sends
 * "2031-05-20" and the API stores it as midnight UTC, so the day to show is
 * the UTC day for every viewer. Formatting it in the viewer's own time zone
 * shifted it back a day west of UTC (20 May appeared as 19 May in New
 * York), and comparing the stored instant with "now" flagged a task overdue
 * from the very start of its due day.
 */

/** "YYYY-MM-DD" of a stored ISO timestamp, i.e. its calendar day in UTC. '' when there is none. */
export function toDateInputValue(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : '';
}

// timeZone: 'UTC' prints the stored day as-is instead of converting it.
const dueDateFormat = new Intl.DateTimeFormat('en-AU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDueDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  // One corrupt record must not take the whole list down: Intl throws on an invalid date.
  return Number.isNaN(date.getTime()) ? '—' : dueDateFormat.format(date);
}

/** Today in the viewer's own time zone, as "YYYY-MM-DD". */
function localToday(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Overdue means the due DAY is before the viewer's today, so a task due
 * today is still on time until tomorrow, in every time zone. ISO day strings
 * compare correctly as plain strings.
 */
export function isOverdue(iso: string | null, status: TaskStatus, now: Date = new Date()): boolean {
  if (!iso || status === 'done') return false;
  return toDateInputValue(iso) < localToday(now);
}
