import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../types/index.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    sendSuccess(res, req.user);
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }

    const updates: { full_name?: string; avatar_url?: string | null } = {};
    if (req.body.full_name !== undefined) {
      updates.full_name = req.body.full_name;
    }
    if (req.body.avatar_url !== undefined) {
      updates.avatar_url = req.body.avatar_url === '' ? null : req.body.avatar_url;
    }

    if (Object.keys(updates).length === 0) {
      sendSuccess(res, req.user);
      return;
    }

    const { data, error } = await req.supabase
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, full_name, avatar_url, role, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new AppError('Failed to update profile', 500);
    }

    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
}
