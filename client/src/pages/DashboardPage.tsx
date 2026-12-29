import { useEffect, useState, useCallback } from 'react';
import { getApiErrorMessage } from '../api/errors';
import type { CreateTaskPayload } from '../api/tasks';
import { useAuth } from '../hooks/useAuth';
import { useTasks } from '../hooks/useTasks';
import TaskCard from '../components/TaskCard';
import TaskFiltersBar from '../components/TaskFilters';
import TaskSummary from '../components/TaskSummary';
import TaskFormModal from '../components/TaskFormModal';
import Pagination from '../components/Pagination';
import type { Task } from '../types';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const {
    data, stats, loading, error,
    filters, fetchTasks,
    createTask, updateTask, deleteTask,
  } = useTasks();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [actionError, setActionError] = useState('');

  // Initial fetch. fetchTasks keeps one identity for the life of the page, so
  // this runs once on mount (twice under React StrictMode in development, the
  // second call cancelling the first).
  useEffect(() => { void fetchTasks(); }, [fetchTasks]);

  // A save or delete error describes the last attempt only. Opening or closing
  // the modal starts a new one, so the old message must not carry over.
  const openCreate = useCallback(() => {
    setActionError('');
    setEditingTask(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((task: Task) => {
    setActionError('');
    setEditingTask(task);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setActionError('');
    setModalOpen(false);
    setEditingTask(null);
  }, []);

  const handleSave = useCallback(
    async (formData: CreateTaskPayload) => {
      setActionError('');
      try {
        if (editingTask) {
          await updateTask(editingTask._id, formData);
        } else {
          await createTask(formData);
        }
        closeModal();
        void fetchTasks();
      } catch (err: unknown) {
        setActionError(getApiErrorMessage(err, 'Failed to save task'));
      }
    },
    [editingTask, createTask, updateTask, closeModal, fetchTasks]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (!window.confirm('Delete this task? This cannot be undone.')) return;
      setActionError('');
      try {
        await deleteTask(id);
        void fetchTasks();
      } catch (err: unknown) {
        setActionError(getApiErrorMessage(err, 'Failed to delete task'));
      }
    },
    [deleteTask, fetchTasks]
  );

  // While the modal is open it shows the save error itself; the page banner
  // is behind the backdrop, and two alerts would announce the message twice.
  const pageError = error || (modalOpen ? '' : actionError);

  return (
    <div className="dashboard">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="dashboard-header">
        <h1 className="dashboard-title">Task Tracker</h1>
        <div className="header-actions">
          <span className="user-greeting">Hi, {user?.name}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        {/* ── Summary bar ──────────────────────────────────────────────── */}
        <TaskSummary stats={stats} />

        {/* ── Filters + add button ─────────────────────────────────────── */}
        <div className="toolbar">
          {/* Not disabled while loading: disabling a focused input blurs it and
              drops the rest of the user's typing. Superseded requests are
              cancelled in useTasks, so concurrent changes are safe. */}
          <TaskFiltersBar
            filters={filters}
            onChange={(overrides) => fetchTasks({ ...overrides, page: 1 })}
          />
          <button className="btn btn-primary" onClick={openCreate}>
            + New task
          </button>
        </div>

        {/* ── Errors ───────────────────────────────────────────────────── */}
        {pageError && (
          <p className="form-error-banner" role="alert">
            {pageError}
          </p>
        )}

        {/* ── Task list ────────────────────────────────────────────────── */}
        {/* Only the very first load shows a placeholder. After that the previous
            results stay on screen, dimmed and not clickable, while the next
            ones arrive: typing or filtering no longer blanks the list and
            makes the page jump. */}
        {loading && !data && <p className="state-msg">Loading…</p>}

        {data && (
          <div className={loading ? 'is-refreshing' : undefined} aria-busy={loading}>
            {data.items.length === 0 ? (
              !error && (
                <div className="empty-state">
                  <p>No tasks found.</p>
                  {(filters.search || filters.status || filters.priority) ? (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => fetchTasks({ search: '', status: '', priority: '', page: 1 })}
                    >
                      Clear filters
                    </button>
                  ) : (
                    <button className="btn btn-primary btn-sm" onClick={openCreate}>
                      Create your first task
                    </button>
                  )}
                </div>
              )
            ) : (
              <>
                <div className="task-grid">
                  {data.items.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      onEdit={openEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>

                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  onPageChange={(p) => fetchTasks({ page: p })}
                />
              </>
            )}
          </div>
        )}
      </main>

      {/* ── Modal ────────────────────────────────────────────────────────── */}
      {modalOpen && (
        <TaskFormModal
          task={editingTask}
          error={actionError}
          onSave={handleSave}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
