import type { ProjectProgress, Task, TaskStatus } from '../types';

export function getInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sanitizeAvatarUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isTaskOverdue(
  task: Pick<Task, 'status' | 'due_date'>,
  referenceDate: Date = new Date()
): boolean {
  if (task.status === 'done' || !task.due_date) {
    return false;
  }
  const todayIso = referenceDate.toISOString().slice(0, 10);
  return task.due_date < todayIso;
}

export function calculateProjectProgress(
  tasks: Array<Pick<Task, 'status' | 'due_date'>>,
  referenceDate: Date = new Date()
): ProjectProgress {
  const totalTasks = tasks.length;
  if (totalTasks === 0) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      pendingTasks: 0,
      overdueTasks: 0,
      progressPercentage: 0,
    };
  }

  let completedTasks = 0;
  let inProgressTasks = 0;
  let pendingTasks = 0;
  let overdueTasks = 0;

  for (const task of tasks) {
    if (task.status === 'done') completedTasks += 1;
    else if (task.status === 'in_progress') inProgressTasks += 1;
    else pendingTasks += 1;

    if (isTaskOverdue(task, referenceDate)) {
      overdueTasks += 1;
    }
  }

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    overdueTasks,
    progressPercentage: Math.round((completedTasks / totalTasks) * 100),
  };
}

export function computeTaskMove(
  tasks: Task[],
  taskId: string,
  targetStatus: TaskStatus,
  targetIndex?: number
): { nextTasks: Task[]; nextPosition: number } {
  const moving = tasks.find((t) => t.id === taskId);
  if (!moving) {
    return { nextTasks: tasks, nextPosition: 0 };
  }

  const withoutMoving = tasks.filter((t) => t.id !== taskId);
  const destinationColumn = withoutMoving
    .filter((t) => t.status === targetStatus)
    .sort((a, b) => a.position - b.position);

  const insertAt =
    targetIndex !== undefined
      ? Math.max(0, Math.min(targetIndex, destinationColumn.length))
      : destinationColumn.length;

  const updatedMoving: Task = {
    ...moving,
    status: targetStatus,
    position: insertAt,
  };

  destinationColumn.splice(insertAt, 0, updatedMoving);

  const reindexedDestination = destinationColumn.map((task, idx) => ({
    ...task,
    position: idx,
  }));

  const otherTasks = withoutMoving.filter((t) => t.status !== targetStatus);

  return {
    nextTasks: [...otherTasks, ...reindexedDestination],
    nextPosition: insertAt,
  };
}

export function formatShortDate(dateValue: string | null | undefined): string {
  if (!dateValue) return 'No date';
  const normalized = dateValue.length === 10 ? `${dateValue}T00:00:00` : dateValue;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(dateValue: string): string {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
