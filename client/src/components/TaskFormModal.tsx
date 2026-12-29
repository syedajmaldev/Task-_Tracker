import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
} from 'react';
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  STATUS_LABELS,
  PRIORITY_LABELS,
  isTaskStatus,
  isTaskPriority,
} from '../constants/task';
import type { CreateTaskPayload } from '../api/tasks';
import type { Task, TaskStatus, TaskPriority } from '../types';
import { toDateInputValue } from '../utils/date';

interface FormState {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** "YYYY-MM-DD" as the date input reports it, or '' when empty. */
  dueDate: string;
}

interface Props {
  task?: Task | null;
  onSave: (data: CreateTaskPayload) => Promise<void>;
  onClose: () => void;
}

export default function TaskFormModal({ task, onSave, onClose }: Props) {
  const [form, setForm] = useState<FormState>({
    title:       task?.title       ?? '',
    description: task?.description ?? '',
    status:      task?.status      ?? 'todo',
    priority:    task?.priority    ?? 'medium',
    dueDate:     toDateInputValue(task?.dueDate),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving]  = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  // Focus title on open
  useEffect(() => { titleRef.current?.focus(); }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    else if (form.title.trim().length > 200) e.title = 'Title cannot exceed 200 characters';
    return e;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);
    try {
      await onSave({
        title:       form.title.trim(),
        description: form.description.trim(),
        status:      form.status,
        priority:    form.priority,
        dueDate:     form.dueDate || null,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    /* Backdrop */
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="modal-title">{task ? 'Edit task' : 'New task'}</h2>
          <button
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <div className="form-group">
              <label htmlFor="m-title">Title *</label>
              <input
                id="m-title"
                ref={titleRef}
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className={errors.title ? 'invalid' : ''}
                aria-describedby={errors.title ? 'm-title-err' : undefined}
              />
              {errors.title && <span id="m-title-err" className="field-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="m-desc">Description</label>
              <textarea
                id="m-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="m-status">Status</label>
                <select
                  id="m-status"
                  value={form.status}
                  onChange={(e) => {
                    const { value } = e.target;
                    if (isTaskStatus(value)) setForm((f) => ({ ...f, status: value }));
                  }}
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="m-priority">Priority</label>
                <select
                  id="m-priority"
                  value={form.priority}
                  onChange={(e) => {
                    const { value } = e.target;
                    if (isTaskPriority(value)) setForm((f) => ({ ...f, priority: value }));
                  }}
                >
                  {TASK_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="m-duedate">Due date</label>
              <input
                id="m-duedate"
                type="date"
                value={form.dueDate ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
