import express, { Router, type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getEnvConfig } from './config/env.js';
import { createAuthMiddleware, type AuthMiddlewareDeps } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createDashboardRoutes } from './routes/dashboardRoutes.js';
import { createFeedbackRoutes } from './routes/feedbackRoutes.js';
import { createHealthRoutes } from './routes/healthRoutes.js';
import { createMessageRoutes } from './routes/messageRoutes.js';
import { createProfileRoutes } from './routes/profileRoutes.js';
import { createProjectRoutes } from './routes/projectRoutes.js';
import { createTaskRoutes } from './routes/taskRoutes.js';

export interface AppOptions {
  authDeps?: AuthMiddlewareDeps;
}

export function createApiRouter(options: AppOptions = {}): Router {
  const apiRouter = Router();
  const authenticate = createAuthMiddleware(options.authDeps);

  apiRouter.use(express.json({ limit: '100kb' }));
  apiRouter.use(createHealthRoutes());
  apiRouter.use(createProfileRoutes(authenticate));
  apiRouter.use(createDashboardRoutes(authenticate));
  apiRouter.use(createProjectRoutes(authenticate));
  apiRouter.use(createTaskRoutes(authenticate));
  apiRouter.use(createMessageRoutes(authenticate));
  apiRouter.use(createFeedbackRoutes(authenticate));

  apiRouter.use(notFoundHandler);
  apiRouter.use(errorHandler);

  return apiRouter;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const env = getEnvConfig();

  const allowedOrigins = env.frontendUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (
          allowedOrigins.includes(origin) ||
          (env.nodeEnv !== 'production' &&
            (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')))
        ) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use('/api', createApiRouter(options));

  return app;
}
