import type { Request, Response } from 'express';
import { getMissingSupabaseEnvVars, isSupabaseConfigured } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(_req: Request, res: Response): void {
  sendSuccess(res, {
    status: 'ok',
    service: 'teamflow-api',
    supabaseConfigured: isSupabaseConfigured(),
    missingEnvVars: getMissingSupabaseEnvVars(),
    timestamp: new Date().toISOString(),
  });
}
