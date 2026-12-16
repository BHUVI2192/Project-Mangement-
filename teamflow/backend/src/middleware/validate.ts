import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../utils/AppError.js';

interface ValidationTarget {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

export function validateRequest(schemas: ValidationTarget) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const parsedParams = schemas.params.safeParse(req.params);
        if (!parsedParams.success) {
          const message = parsedParams.error.issues[0]?.message || 'Invalid URL parameters';
          throw new AppError(message, 400);
        }
        req.params = parsedParams.data as Record<string, string>;
      }

      if (schemas.query) {
        const parsedQuery = schemas.query.safeParse(req.query);
        if (!parsedQuery.success) {
          const message = parsedQuery.error.issues[0]?.message || 'Invalid query parameters';
          throw new AppError(message, 400);
        }
        Object.assign(req.query, parsedQuery.data);
      }

      if (schemas.body) {
        const parsedBody = schemas.body.safeParse(req.body);
        if (!parsedBody.success) {
          const issue = parsedBody.error.issues[0];
          const message = issue?.message || 'Invalid request payload';
          throw new AppError(message, 400);
        }
        req.body = parsedBody.data;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
