import { Router, type RequestHandler } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';

export function createDashboardRoutes(authenticate: RequestHandler): Router {
  const router = Router();
  router.get('/dashboard', authenticate, getDashboard);
  return router;
}
