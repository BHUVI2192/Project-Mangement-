import { Router, type RequestHandler } from 'express';
import {
  createTaskController,
  deleteTaskController,
  listMyTasksController,
  listTasksController,
  updateTaskController,
} from '../controllers/taskController.js';
import { requireProjectMember } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validate.js';
import { createTaskSchema, updateTaskSchema, uuidParamSchema } from '../validators/schemas.js';

export function createTaskRoutes(authenticate: RequestHandler): Router {
  const router = Router();

  router.get('/tasks/my', authenticate, listMyTasksController);

  router.get(
    '/projects/:id/tasks',
    authenticate,
    validateRequest({ params: uuidParamSchema('id') }),
    requireProjectMember(),
    listTasksController
  );

  router.post(
    '/projects/:id/tasks',
    authenticate,
    validateRequest({ params: uuidParamSchema('id'), body: createTaskSchema }),
    requireProjectMember(['owner', 'member']),
    createTaskController
  );

  router.patch(
    '/tasks/:taskId',
    authenticate,
    validateRequest({ params: uuidParamSchema('taskId'), body: updateTaskSchema }),
    updateTaskController
  );

  router.delete(
    '/tasks/:taskId',
    authenticate,
    validateRequest({ params: uuidParamSchema('taskId') }),
    deleteTaskController
  );

  return router;
}
