import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

interface AppLayoutProps {
  title: string;
  breadcrumbs?: Array<{ label: string; to?: string }>;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppLayout({ title, breadcrumbs, actions, children }: AppLayoutProps) {
  const { profile, authUser, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = profile?.full_name || authUser?.email?.split('@')[0] || 'User';
  const roleLabel = profile?.role === 'faculty' ? 'Faculty Mentor' : 'Student';

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/projects', label: 'My Projects', icon: FolderKanban },
    ...(profile?.role !== 'faculty'
      ? [{ to: '/my-tasks', label: 'My Tasks', icon: CheckSquare }]
      : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#2A2D32]">
          <Link
            to="/dashboard"
            onClick={onNavigate}
            className="font-display text-lg font-bold tracking-tight text-[#171717] dark:text-[#F4F4F5] whitespace-nowrap"
          >
            TeamFlow
          </Link>
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-md text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Primary" className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#4F46E5]/10 text-[#4F46E5] dark:bg-[#818CF8]/15 dark:text-[#818CF8]'
                      : 'text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-[#E5E7EB] dark:border-[#2A2D32] space-y-3">
        <div className="flex items-center gap-3">
          <Avatar name={displayName} url={profile?.avatar_url} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5] truncate">
              {displayName}
            </p>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA] truncate">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-xs font-medium text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315] transition-colors whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#111315] text-[#171717] dark:text-[#F4F4F5] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-[#FFFFFF] dark:bg-[#191C20] border-r border-[#E5E7EB] dark:border-[#2A2D32] h-full">
            {renderSidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {breadcrumbs && breadcrumbs.length > 0 ? (
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-1.5 text-sm text-[#737373] dark:text-[#A1A1AA] truncate"
                >
                  {breadcrumbs.map((crumb, idx) => (
                    <React.Fragment key={crumb.label}>
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      {crumb.to ? (
                        <Link
                          to={crumb.to}
                          className="hover:text-[#171717] dark:hover:text-[#F4F4F5] transition-colors truncate"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="font-medium text-[#171717] dark:text-[#F4F4F5] truncate">
                          {crumb.label}
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
              ) : (
                <h1 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5] truncate">
                  {title}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {actions}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5] transition-colors"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
