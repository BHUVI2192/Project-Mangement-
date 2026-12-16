import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../types/index.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createProject,
  createProjectInvitation,
  deleteProject,
  getProjectDetails,
  joinProjectWithCode,
  listProjectMembers,
  listUserProjects,
  removeProjectMember,
  revokeProjectInvitation,
  updateProject,
} from '../services/projectService.js';

export async function listProjectsController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const projects = await listUserProjects(req.supabase, req.user.id);
    sendSuccess(res, projects);
  } catch (error) {
    next(error);
  }
}

export async function createProjectController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const project = await createProject(req.supabase, req.body);
    sendSuccess(res, project, 201);
  } catch (error) {
    next(error);
  }
}

export async function getProjectController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase || !req.memberRole) {
      throw new AppError('Authentication required', 401);
    }
    const project = await getProjectDetails(req.supabase, req.params.id, req.memberRole);
    sendSuccess(res, project);
  } catch (error) {
    next(error);
  }
}

export async function updateProjectController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const updated = await updateProject(req.supabase, req.params.id, req.body);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteProjectController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    await deleteProject(req.supabase, req.params.id);
    sendSuccess(res, { deleted: true, id: req.params.id });
  } catch (error) {
    next(error);
  }
}

export async function listMembersController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const members = await listProjectMembers(req.supabase, req.params.id);
    sendSuccess(res, members);
  } catch (error) {
    next(error);
  }
}

export async function removeMemberController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    await removeProjectMember(req.supabase, req.params.id, req.params.userId, req.user.id);
    sendSuccess(res, { removed: true, userId: req.params.userId });
  } catch (error) {
    next(error);
  }
}

export async function createInvitationController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const result = await createProjectInvitation(
      req.supabase,
      req.params.id,
      req.user.id,
      req.body.invited_role,
      req.body.expires_in_days
    );
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function revokeInvitationController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const revoked = await revokeProjectInvitation(
      req.supabase,
      req.params.id,
      req.params.invitationId
    );
    sendSuccess(res, revoked);
  } catch (error) {
    next(error);
  }
}

export async function joinProjectController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.supabase) {
      throw new AppError('Authentication required', 401);
    }
    const joined = await joinProjectWithCode(req.supabase, req.body.code);
    sendSuccess(res, joined);
  } catch (error) {
    next(error);
  }
}
