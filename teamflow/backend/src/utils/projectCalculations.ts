import type { TaskRecord } from '../types/index.js';

export interface ProjectProgressSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  progressPercentage: number;
}

export function isTaskOverdue(
  task: Pick<TaskRecord, 'status' | 'due_date'>,
  referenceDate: Date = new Date()
): boolean {
  if (task.status === 'done' || !task.due_date) {
    return false;
  }
  const todayIso = referenceDate.toISOString().slice(0, 10);
  return task.due_date < todayIso;
}

export function calculateProjectProgress(
  tasks: Array<Pick<TaskRecord, 'status' | 'due_date'>>,
  referenceDate: Date = new Date()
): ProjectProgressSummary {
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
    if (task.status === 'done') {
      completedTasks += 1;
    } else if (task.status === 'in_progress') {
      inProgressTasks += 1;
    } else {
      pendingTasks += 1;
    }

    if (isTaskOverdue(task, referenceDate)) {
      overdueTasks += 1;
    }
  }

  const progressPercentage = Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    overdueTasks,
    progressPercentage,
  };
}
