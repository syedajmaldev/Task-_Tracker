import type { Task } from '../types';

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

const STATUS_LABEL: Record<string, string> = {
  todo:          'To Do',
  'in-progress': 'In Progress',
  done:          'Done',
};

const PRIORITY_CLASS: Record<string, string> = {
  low:    'priority-low',
  medium: 'priority-medium',
  high:   'priority-high',
};

function formatDueDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('en-AU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export default function TaskCard({ task, onEdit, onDelete }: Props) {
  const isOverdue =
    task.dueDate
    && task.status !== 'done'
    && new Date(task.dueDate) < new Date();

  return (
    <article className={`task-card ${isOverdue ? 'task-overdue' : ''}`}>
      <div className="task-card-header">
        <span className={`badge badge-status badge-${task.status}`}>
          {STATUS_LABEL[task.status] ?? task.status}
        </span>
        <span className={`badge badge-priority ${PRIORITY_CLASS[task.priority]}`}>
          {task.priority}
        </span>
      </div>

      <h3 className="task-title">{task.title}</h3>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-meta">
        <span className={`task-due ${isOverdue ? 'overdue-label' : ''}`}>
          Due: {formatDueDate(task.dueDate)}
          {isOverdue && ' — overdue'}
        </span>
      </div>

      <div className="task-actions">
        <button
          className="btn btn-sm btn-ghost"
          onClick={() => onEdit(task)}
          aria-label={`Edit task: ${task.title}`}
        >
          Edit
        </button>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => onDelete(task._id)}
          aria-label={`Delete task: ${task.title}`}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
