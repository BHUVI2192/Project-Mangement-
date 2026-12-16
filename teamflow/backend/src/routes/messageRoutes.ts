import { Router, type RequestHandler } from 'express';
import {
  createMessageController,
  deleteMessageController,
  listMessagesController,
} from '../controllers/collaborationController.js';
import { requireProjectMember } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validate.js';
import {
  createMessageSchema,
  paginationQuerySchema,
  uuidParamSchema,
} from '../validators/schemas.js';

export function createMessageRoutes(authenticate: RequestHandler): Router {
  const router = Router();

  router.get(
    '/projects/:id/messages',
    authenticate,
    validateRequest({ params: uuidParamSchema('id'), query: paginationQuerySchema }),
    requireProjectMember(),
    listMessagesController
  );

  router.post(
    '/projects/:id/messages',
    authenticate,
    validateRequest({ params: uuidParamSchema('id'), body: createMessageSchema }),
    requireProjectMember(),
    createMessageController
  );

  router.delete(
    '/messages/:messageId',
    authenticate,
    validateRequest({ params: uuidParamSchema('messageId') }),
    deleteMessageController
  );

  return router;
}
