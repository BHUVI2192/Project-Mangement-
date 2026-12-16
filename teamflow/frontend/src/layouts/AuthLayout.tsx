import React from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#111315] text-[#171717] dark:text-[#F4F4F5] flex flex-col">
      <header className="w-full border-b border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20]">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#171717] dark:text-[#F4F4F5] whitespace-nowrap shrink-0"
          >
            TeamFlow
          </Link>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5] transition-colors"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <Link
              to="/login"
              className="text-sm font-medium text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5] whitespace-nowrap"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-8">
        <div className="w-full max-w-md rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6 sm:p-7 shadow-xs">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#171717] dark:text-[#F4F4F5]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-[#737373] dark:text-[#A1A1AA]">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
