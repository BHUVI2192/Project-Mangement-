import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getEnvConfig, isSupabaseConfigured } from './env.js';
import { AppError } from '../utils/AppError.js';

export function createAnonSupabaseClient(): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getEnvConfig();
  if (!isSupabaseConfigured()) {
    throw new AppError(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.',
      503
    );
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Creates a request-scoped Supabase client using the caller's JWT access token.
 * PostgreSQL Row-Level Security (RLS) policies remain enforced for this user.
 */
export function createUserSupabaseClient(accessToken: string): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getEnvConfig();
  if (!isSupabaseConfigured()) {
    throw new AppError(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.',
      503
    );
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
