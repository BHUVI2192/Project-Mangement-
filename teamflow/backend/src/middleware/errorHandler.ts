import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/apiResponse.js';

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 'API endpoint not found', 404);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  // Handle malformed JSON bodies safely
  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, 'Malformed JSON request body', 400);
    return;
  }

  // Log internally without exposing sensitive details or stack traces to client
  if (process.env.NODE_ENV !== 'test') {
    console.error('[TeamFlow API Error]', err instanceof Error ? err.message : 'Unknown error');
  }

  sendError(res, 'An unexpected server error occurred', 500);
}
