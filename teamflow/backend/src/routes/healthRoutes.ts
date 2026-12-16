import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';

export function createHealthRoutes(): Router {
  const router = Router();
  router.get('/health', getHealth);
  return router;
}
