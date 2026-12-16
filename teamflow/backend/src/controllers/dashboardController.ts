import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../types/index.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getDashboardSummary } from '../services/projectService.js';

export async function getDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const summary = await getDashboardSummary(req.supabase, req.user);
    sendSuccess(res, summary);
  } catch (error) {
    next(error);
  }
}
