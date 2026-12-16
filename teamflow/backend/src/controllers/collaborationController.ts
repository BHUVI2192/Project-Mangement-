import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../types/index.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createProjectFeedback,
  createProjectMessage,
  deleteProjectFeedback,
  deleteProjectMessage,
  listProjectFeedback,
  listProjectMessages,
  updateProjectFeedback,
} from '../services/collaborationService.js';

export async function listMessagesController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 30;
    const result = await listProjectMessages(req.supabase, req.params.id, page, limit);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function createMessageController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const message = await createProjectMessage(
      req.supabase,
      req.params.id,
      req.user.id,
      req.body.content
    );
    sendSuccess(res, message, 201);
  } catch (error) {
    next(error);
  }
}

export async function deleteMessageController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    await deleteProjectMessage(req.supabase, req.params.messageId, req.user.id);
    sendSuccess(res, { deleted: true, id: req.params.messageId });
  } catch (error) {
    next(error);
  }
}

export async function listFeedbackController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const items = await listProjectFeedback(req.supabase, req.params.id);
    sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
}

export async function createFeedbackController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase || !req.memberRole) {
      throw new AppError('Authentication required', 401);
    }
    const item = await createProjectFeedback(
      req.supabase,
      req.params.id,
      req.user.id,
      req.memberRole,
      req.body.content
    );
    sendSuccess(res, item, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateFeedbackController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const updated = await updateProjectFeedback(
      req.supabase,
      req.params.feedbackId,
      req.user.id,
      req.body.content
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteFeedbackController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    await deleteProjectFeedback(req.supabase, req.params.feedbackId, req.user.id);
    sendSuccess(res, { deleted: true, id: req.params.feedbackId });
  } catch (error) {
    next(error);
  }
}
