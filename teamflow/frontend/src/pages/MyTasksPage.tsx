import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { SkeletonBlock } from '../components/Skeleton';
import { useToast } from '../contexts/ToastContext';
import { AppLayout } from '../layouts/AppLayout';
import { apiClient } from '../services/apiClient';
import type { Task, TaskStatus } from '../types';
import { formatShortDate, isTaskOverdue } from '../utils/projectMetrics';

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

export function MyTasksPage() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiClient
      .listMyTasks()
      .then((items) => {
        if (mounted) setTasks(items);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load your tasks.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleStatusChange = async (taskId: string, nextStatus: TaskStatus) => {
    setUpdatingId(taskId);
    const previous = tasks;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)));
    try {
      await apiClient.updateTask(taskId, { status: nextStatus });
      showToast('Task status updated', 'success');
    } catch (err) {
      setTasks(previous);
      showToast(err instanceof Error ? err.message : 'Unable to update task status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = tasks.filter((t) =>
    statusFilter === 'all' ? true : t.status === statusFilter
  );

  return (
    <AppLayout title="My Tasks" breadcrumbs={[{ label: 'My Tasks' }]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
              Tasks assigned to you
            </h1>
            <p className="mt-1 text-sm text-[#737373] dark:text-[#A1A1AA]">
              Track your assigned deliverables across all active projects.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] self-start">
            {(['all', 'todo', 'in_progress', 'done'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-[#4F46E5] text-white dark:bg-[#818CF8] dark:text-[#111315]'
                    : 'text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {tab === 'all' ? 'All' : STATUS_LABEL[tab]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-16 w-full" />
            <SkeletonBlock className="h-16 w-full" />
            <SkeletonBlock className="h-16 w-full" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-10 text-center">
            <CheckCircle2 className="h-8 w-8 mx-auto text-[#737373] dark:text-[#A1A1AA] mb-3" />
            <p className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5]">
              No tasks found in this view
            </p>
            <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
              Tasks assigned to you inside any project will appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] overflow-hidden">
            <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2A2D32]">
              {filtered.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <li
                    key={task.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5] truncate">
                          {task.title}
                        </span>
                        {overdue && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
                        {task.project?.name || 'Project'} ·{' '}
                        <span className="capitalize">{task.priority} priority</span> · Due{' '}
                        <span className="font-mono-tabular">{formatShortDate(task.due_date)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <label htmlFor={`status-${task.id}`} className="sr-only">
                        Task status for {task.title}
                      </label>
                      <select
                        id={`status-${task.id}`}
                        value={task.status}
                        disabled={updatingId === task.id}
                        onChange={(e) =>
                          handleStatusChange(task.id, e.target.value as TaskStatus)
                        }
                        className="rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-2.5 py-1.5 text-xs text-[#171717] dark:text-[#F4F4F5]"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>

                      <Link
                        to={`/projects/${task.project_id}?tab=tasks`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline whitespace-nowrap"
                      >
                        <span>Board</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
