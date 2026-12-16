import type { NextFunction, Response } from 'express';
import type { AccountRole, AuthenticatedRequest, MemberRole } from '../types/index.js';
import { AppError } from '../utils/AppError.js';

export function requireAccountRole(...allowedRoles: AccountRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `This action requires a ${allowedRoles.join(' or ')} account role`,
          403
        )
      );
      return;
    }

    next();
  };
}

export function requireProjectMember(allowedMemberRoles?: MemberRole[]) {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user || !req.supabase) {
        throw new AppError('Authentication required', 401);
      }

      const projectId = req.params.id || req.params.projectId;
      if (!projectId) {
        throw new AppError('Project identifier is required', 400);
      }

      const { data: membership, error } = await req.supabase
        .from('project_members')
        .select('member_role')
        .eq('project_id', projectId)
        .eq('user_id', req.user.id)
        .maybeSingle();

      if (error) {
        throw new AppError('Unable to verify project membership', 500);
      }

      if (!membership) {
        throw new AppError('You do not have access to this project', 403);
      }

      const memberRole = membership.member_role as MemberRole;
      if (allowedMemberRoles && !allowedMemberRoles.includes(memberRole)) {
        throw new AppError(
          'You do not have permission to perform this action in this project',
          403
        );
      }

      req.memberRole = memberRole;
      next();
    } catch (error) {
      next(error);
    }
  };
}
