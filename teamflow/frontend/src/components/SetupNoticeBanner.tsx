import { AlertCircle } from 'lucide-react';
import { getMissingFrontendEnvVars } from '../lib/supabase';

export function SetupNoticeBanner({ compact = false }: { compact?: boolean }) {
  const missing = getMissingFrontendEnvVars();
  if (missing.length === 0) return null;

  return (
    <div
      role="alert"
      className={`rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 ${
        compact ? 'p-3.5 text-xs' : 'p-4 text-sm'
      } text-[#171717] dark:text-[#F4F4F5]`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold">Supabase configuration required</p>
          <p className="text-[#737373] dark:text-[#A1A1AA] leading-snug">
            Add <span className="font-mono-tabular">{missing.join(', ')}</span> to{' '}
            <span className="font-mono-tabular">frontend/.env</span> and apply{' '}
            <span className="font-mono-tabular">001_initial_schema.sql</span> to enable sign-in.
          </p>
        </div>
      </div>
    </div>
  );
}
