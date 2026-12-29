import { STATUS_LABELS, type TaskPriority } from '../constants/task';
import type { Task } from '../types';
import { formatDueDate, isOverdue } from '../utils/date';

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_CLASS: Record<TaskPriority, string> = {
  low:    'priority-low',
  medium: 'priority-medium',
  high:   'priority-high',
};

export default function TaskCard({ task, onEdit, onDelete }: Props) {
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <article className={`task-card ${overdue ? 'task-overdue' : ''}`}>
      <div className="task-card-header">
        <span className={`badge badge-status badge-${task.status}`}>
          {STATUS_LABELS[task.status]}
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
        <span className={`task-due ${overdue ? 'overdue-label' : ''}`}>
          Due: {formatDueDate(task.dueDate)}
          {overdue && ' — overdue'}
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
