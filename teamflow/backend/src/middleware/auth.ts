import type { NextFunction, Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createUserSupabaseClient } from '../config/supabase.js';
import { isSupabaseConfigured } from '../config/env.js';
import type { AuthenticatedRequest, UserProfile } from '../types/index.js';
import { AppError } from '../utils/AppError.js';

export interface AuthMiddlewareDeps {
  createClientForToken?: (accessToken: string) => SupabaseClient;
  isConfigured?: () => boolean;
}

export function createAuthMiddleware(deps: AuthMiddlewareDeps = {}) {
  const createClientForToken = deps.createClientForToken ?? createUserSupabaseClient;
  const checkConfigured = deps.isConfigured ?? isSupabaseConfigured;

  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!checkConfigured()) {
        throw new AppError(
          'Authentication service is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY.',
          503
        );
      }

      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Authentication required. Missing Bearer token.', 401);
      }

      const accessToken = authHeader.slice('Bearer '.length).trim();
      if (!accessToken) {
        throw new AppError('Authentication required. Empty Bearer token.', 401);
      }

      const supabase = createClientForToken(accessToken);
      const { data: userData, error: authError } = await supabase.auth.getUser(accessToken);

      if (authError || !userData?.user) {
        throw new AppError('Invalid or expired session token. Please sign in again.', 401);
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, role, created_at, updated_at')
        .eq('id', userData.user.id)
        .single();

      if (profileError || !profile) {
        throw new AppError('User profile not found. Complete registration or contact support.', 401);
      }

      req.accessToken = accessToken;
      req.supabase = supabase;
      req.user = profile as UserProfile;

      next();
    } catch (error) {
      next(error);
    }
  };
}
