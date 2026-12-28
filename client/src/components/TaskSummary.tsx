import type { StatusStat } from '../types';

interface Props {
  stats: StatusStat[];
}

const LABELS: Record<string, string> = {
  todo:        'To Do',
  'in-progress': 'In Progress',
  done:        'Done',
};

const STATUS_CLASS: Record<string, string> = {
  todo:        'stat-todo',
  'in-progress': 'stat-inprogress',
  done:        'stat-done',
};

export default function TaskSummary({ stats }: Props) {
  const total = stats.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="summary-bar" role="region" aria-label="Task summary">
      {stats.map(({ status, count }) => (
        <div key={status} className={`summary-stat ${STATUS_CLASS[status] ?? ''}`}>
          <span className="stat-count">{count}</span>
          <span className="stat-label">{LABELS[status] ?? status}</span>
        </div>
      ))}
      <div className="summary-stat stat-total">
        <span className="stat-count">{total}</span>
        <span className="stat-label">Total</span>
      </div>
    </div>
  );
}
