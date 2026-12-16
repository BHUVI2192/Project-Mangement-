import { Router, type RequestHandler } from 'express';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import { validateRequest } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/schemas.js';

export function createProfileRoutes(authenticate: RequestHandler): Router {
  const router = Router();
  router.get('/profile', authenticate, getProfile);
  router.patch(
    '/profile',
    authenticate,
    validateRequest({ body: updateProfileSchema }),
    updateProfile
  );
  return router;
}
