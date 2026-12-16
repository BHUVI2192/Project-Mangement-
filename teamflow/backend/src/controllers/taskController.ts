import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../types/index.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createTask,
  deleteTask,
  listAssignedTasksForUser,
  listProjectTasks,
  updateTask,
} from '../services/taskService.js';

export async function listTasksController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const tasks = await listProjectTasks(req.supabase, req.params.id);
    sendSuccess(res, tasks);
  } catch (error) {
    next(error);
  }
}

export async function listMyTasksController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const tasks = await listAssignedTasksForUser(req.supabase, req.user.id);
    sendSuccess(res, tasks);
  } catch (error) {
    next(error);
  }
}

export async function createTaskController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase || !req.memberRole) {
      throw new AppError('Authentication required', 401);
    }
    const task = await createTask(
      req.supabase,
      req.params.id,
      req.user,
      req.memberRole,
      req.body
    );
    sendSuccess(res, task, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateTaskController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const updated = await updateTask(req.supabase, req.params.taskId, req.user, req.body);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteTaskController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    await deleteTask(req.supabase, req.params.taskId, req.user);
    sendSuccess(res, { deleted: true, id: req.params.taskId });
  } catch (error) {
    next(error);
  }
}
