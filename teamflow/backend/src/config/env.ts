import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  frontendUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export function getEnvConfig(): EnvConfig {
  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    supabaseUrl: (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim(),
    supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim(),
  };
}

export function getMissingSupabaseEnvVars(): string[] {
  const config = getEnvConfig();
  const missing: string[] = [];
  if (!config.supabaseUrl) missing.push('SUPABASE_URL');
  if (!config.supabaseAnonKey) missing.push('SUPABASE_ANON_KEY');
  return missing;
}

export function isSupabaseConfigured(): boolean {
  return getMissingSupabaseEnvVars().length === 0;
}

export function validateEnvOnStartup(): { valid: boolean; missing: string[] } {
  const missing = getMissingSupabaseEnvVars();
  if (missing.length > 0) {
    console.warn(
      `[TeamFlow] Missing required Supabase environment variables: ${missing.join(', ')}. ` +
        'Configure backend/.env to enable authenticated database operations.'
    );
  }
  return { valid: missing.length === 0, missing };
}
