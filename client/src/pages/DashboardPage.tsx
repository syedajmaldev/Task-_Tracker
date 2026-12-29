import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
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

  // Initial fetch
  useEffect(() => { fetchTasks(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openCreate = useCallback(() => {
    setEditingTask(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingTask(null);
  }, []);

  const handleSave = useCallback(
    async (formData: Partial<{ title: string; description: string; status: Task['status']; priority: Task['priority']; dueDate: string | null }>) => {
      setActionError('');
      try {
        if (editingTask) {
          await updateTask(editingTask._id, formData);
        } else {
          await createTask(formData as Parameters<typeof createTask>[0]);
        }
        closeModal();
        fetchTasks();
      } catch (err: unknown) {
        setActionError(
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message
          ?? 'Failed to save task'
        );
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
        fetchTasks();
      } catch (err: unknown) {
        setActionError(
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message
          ?? 'Failed to delete task'
        );
      }
    },
    [deleteTask, fetchTasks]
  );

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
        {(error || actionError) && (
          <p className="form-error-banner" role="alert">
            {error || actionError}
          </p>
        )}

        {/* ── Task list ────────────────────────────────────────────────── */}
        {loading && <p className="state-msg">Loading…</p>}

        {!loading && !error && data?.items.length === 0 && (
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
        )}

        {!loading && data && data.items.length > 0 && (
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
      </main>

      {/* ── Modal ────────────────────────────────────────────────────────── */}
      {modalOpen && (
        <TaskFormModal
          task={editingTask}
          onSave={handleSave}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
