import { Router, type RequestHandler } from 'express';
import {
  createInvitationController,
  createProjectController,
  deleteProjectController,
  getProjectController,
  joinProjectController,
  listMembersController,
  listProjectsController,
  removeMemberController,
  revokeInvitationController,
  updateProjectController,
} from '../controllers/projectController.js';
import { requireAccountRole, requireProjectMember } from '../middleware/authorize.js';
import { joinInvitationRateLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validate.js';
import {
  createInvitationSchema,
  createProjectSchema,
  joinProjectSchema,
  projectInvitationParamsSchema,
  projectMemberParamsSchema,
  updateProjectSchema,
  uuidParamSchema,
} from '../validators/schemas.js';

export function createProjectRoutes(authenticate: RequestHandler): Router {
  const router = Router();

  router.get('/projects', authenticate, listProjectsController);

  router.post(
    '/projects',
    authenticate,
    requireAccountRole('student'),
    validateRequest({ body: createProjectSchema }),
    createProjectController
  );

  router.post(
    '/projects/join',
    authenticate,
    joinInvitationRateLimiter,
    validateRequest({ body: joinProjectSchema }),
    joinProjectController
  );

  router.get(
    '/projects/:id',
    authenticate,
    validateRequest({ params: uuidParamSchema('id') }),
    requireProjectMember(),
    getProjectController
  );

  router.patch(
    '/projects/:id',
    authenticate,
    validateRequest({ params: uuidParamSchema('id'), body: updateProjectSchema }),
    requireProjectMember(['owner']),
    updateProjectController
  );

  router.delete(
    '/projects/:id',
    authenticate,
    validateRequest({ params: uuidParamSchema('id') }),
    requireProjectMember(['owner']),
    deleteProjectController
  );

  router.get(
    '/projects/:id/members',
    authenticate,
    validateRequest({ params: uuidParamSchema('id') }),
    requireProjectMember(),
    listMembersController
  );

  router.delete(
    '/projects/:id/members/:userId',
    authenticate,
    validateRequest({ params: projectMemberParamsSchema }),
    requireProjectMember(['owner']),
    removeMemberController
  );

  router.post(
    '/projects/:id/invitations',
    authenticate,
    validateRequest({ params: uuidParamSchema('id'), body: createInvitationSchema }),
    requireProjectMember(['owner']),
    createInvitationController
  );

  router.delete(
    '/projects/:id/invitations/:invitationId',
    authenticate,
    validateRequest({ params: projectInvitationParamsSchema }),
    requireProjectMember(['owner']),
    revokeInvitationController
  );

  return router;
}
