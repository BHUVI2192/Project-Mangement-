import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus, Search } from 'lucide-react';
import { SkeletonBlock } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { AppLayout } from '../layouts/AppLayout';
import { apiClient } from '../services/apiClient';
import type { Project } from '../types';
import { formatShortDate } from '../utils/projectMetrics';

export function ProjectsListPage() {
  const { profile } = useAuth();
  const isFaculty = profile?.role === 'faculty';

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('active');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let mounted = true;
    apiClient
      .listProjects()
      .then((items) => {
        if (mounted) setProjects(items);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load projects.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const visibleProjects = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.subject.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AppLayout
      title="My Projects"
      breadcrumbs={[{ label: 'My Projects' }]}
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/projects/join"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315] whitespace-nowrap"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Join project</span>
          </Link>
          {!isFaculty && (
            <Link
              to="/projects/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>New project</span>
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] self-start">
            {(['active', 'archived', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-[#4F46E5] text-white dark:bg-[#818CF8] dark:text-[#111315]'
                    : 'text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[#737373] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
            <label htmlFor="projects-search" className="sr-only">
              Search projects
            </label>
            <input
              id="projects-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name or course..."
              className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] pl-9 pr-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SkeletonBlock className="h-40 rounded-lg" />
            <SkeletonBlock className="h-40 rounded-lg" />
            <SkeletonBlock className="h-40 rounded-lg" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        ) : visibleProjects.length === 0 ? (
          <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-10 text-center">
            <p className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5]">
              No matching projects found
            </p>
            <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
              Adjust your filter or join a project using an invitation code.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleProjects.map((project) => {
              const pct = project.progress?.progressPercentage ?? 0;
              return (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5 hover:border-[#4F46E5]/50 dark:hover:border-[#818CF8]/50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5] line-clamp-1">
                        {project.name}
                      </h2>
                      <span className="text-xs font-mono-tabular text-[#737373] dark:text-[#A1A1AA]">
                        {pct}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
                      {project.subject} · <span className="capitalize">{project.member_role}</span>
                      {project.status === 'archived' ? ' · Archived' : ''}
                    </p>
                    {project.description && (
                      <p className="mt-3 text-xs text-[#737373] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#2A2D32] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4F46E5] dark:bg-[#818CF8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#737373] dark:text-[#A1A1AA] font-mono-tabular">
                      <span>{project.member_count ?? 1} members</span>
                      <span>Due {formatShortDate(project.deadline)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
