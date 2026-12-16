import { Router, type RequestHandler } from 'express';
import {
  createFeedbackController,
  deleteFeedbackController,
  listFeedbackController,
  updateFeedbackController,
} from '../controllers/collaborationController.js';
import { requireProjectMember } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validate.js';
import {
  createFeedbackSchema,
  updateFeedbackSchema,
  uuidParamSchema,
} from '../validators/schemas.js';

export function createFeedbackRoutes(authenticate: RequestHandler): Router {
  const router = Router();

  router.get(
    '/projects/:id/feedback',
    authenticate,
    validateRequest({ params: uuidParamSchema('id') }),
    requireProjectMember(),
    listFeedbackController
  );

  router.post(
    '/projects/:id/feedback',
    authenticate,
    validateRequest({ params: uuidParamSchema('id'), body: createFeedbackSchema }),
    requireProjectMember(['mentor']),
    createFeedbackController
  );

  router.patch(
    '/feedback/:feedbackId',
    authenticate,
    validateRequest({ params: uuidParamSchema('feedbackId'), body: updateFeedbackSchema }),
    updateFeedbackController
  );

  router.delete(
    '/feedback/:feedbackId',
    authenticate,
    validateRequest({ params: uuidParamSchema('feedbackId') }),
    deleteFeedbackController
  );

  return router;
}
