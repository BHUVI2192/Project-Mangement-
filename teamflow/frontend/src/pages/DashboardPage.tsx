import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FolderPlus, KeyRound, Plus } from 'lucide-react';
import { DashboardSkeleton } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { AppLayout } from '../layouts/AppLayout';
import { apiClient } from '../services/apiClient';
import type { DashboardData } from '../types';
import { formatDateTime, formatShortDate } from '../utils/projectMetrics';

export function DashboardPage() {
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isFaculty = profile?.role === 'faculty';

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiClient
      .getDashboard()
      .then((summary) => {
        if (mounted) {
          setData(summary);
          setError('');
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AppLayout
      title="Dashboard"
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
              <span>Create project</span>
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#171717] dark:text-[#F4F4F5]">
            Welcome back, {profile?.full_name || 'there'}
          </h1>
          <p className="mt-1 text-sm text-[#737373] dark:text-[#A1A1AA]">
            {isFaculty
              ? 'Overview of student projects you mentor and their milestone progress.'
              : 'Summary of your active academic projects, tasks, and upcoming deadlines.'}
          </p>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-5 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        ) : data ? (
          <>
            {/* Real Database Metric Strip */}
            <section
              aria-label="Workspace summary"
              className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5">
                <p className="text-xs font-medium text-[#737373] dark:text-[#A1A1AA]">
                  {isFaculty ? 'Mentored projects' : 'Active projects'}
                </p>
                <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  {data.stats.activeProjectCount}
                </p>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5">
                <p className="text-xs font-medium text-[#737373] dark:text-[#A1A1AA]">
                  Pending tasks
                </p>
                <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  {data.stats.pendingTaskCount}
                </p>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5">
                <p className="text-xs font-medium text-[#737373] dark:text-[#A1A1AA]">
                  Completed tasks
                </p>
                <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  {data.stats.completedTaskCount}
                </p>
              </div>
            </section>

            {/* Projects + Side Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Project Cards */}
              <section className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
                    {isFaculty ? 'Projects you mentor' : 'Your projects'}
                  </h2>
                  <Link
                    to="/projects"
                    className="text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline"
                  >
                    View all
                  </Link>
                </div>

                {data.projects.length === 0 ? (
                  <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-8 text-center">
                    <FolderPlus className="h-8 w-8 mx-auto text-[#737373] dark:text-[#A1A1AA] mb-3" />
                    <h3 className="text-sm font-semibold text-[#171717] dark:text-[#F4F4F5]">
                      No projects yet
                    </h3>
                    <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA] max-w-sm mx-auto">
                      {isFaculty
                        ? 'Enter a mentor invitation code shared by a student project owner to begin.'
                        : 'Create a new course project or join an existing group with an invitation code.'}
                    </p>
                    <div className="mt-5 flex items-center justify-center gap-3">
                      {!isFaculty && (
                        <Link
                          to="/projects/new"
                          className="px-4 py-2 text-xs font-medium rounded-md bg-[#4F46E5] text-white dark:bg-[#818CF8] dark:text-[#111315]"
                        >
                          Create project
                        </Link>
                      )}
                      <Link
                        to="/projects/join"
                        className="px-4 py-2 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5]"
                      >
                        Join with code
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {data.projects.slice(0, 6).map((project) => {
                      const pct = project.progress?.progressPercentage ?? 0;
                      return (
                        <Link
                          key={project.id}
                          to={`/projects/${project.id}`}
                          className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5 hover:border-[#4F46E5]/50 dark:hover:border-[#818CF8]/50 transition-colors flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-sm font-semibold text-[#171717] dark:text-[#F4F4F5] line-clamp-1">
                                {project.name}
                              </h3>
                              <span className="text-xs font-mono-tabular text-[#737373] dark:text-[#A1A1AA] shrink-0">
                                {pct}%
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
                              {project.subject} ·{' '}
                              <span className="capitalize">{project.member_role}</span>
                            </p>
                          </div>

                          <div className="mt-4 space-y-2.5">
                            <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#2A2D32] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#4F46E5] dark:bg-[#818CF8]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-xs text-[#737373] dark:text-[#A1A1AA] font-mono-tabular">
                              <span>
                                {project.progress?.completedTasks ?? 0}/
                                {project.progress?.totalTasks ?? 0} tasks
                              </span>
                              <span>Due {formatShortDate(project.deadline)}</span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Deadlines & Activity */}
              <div className="space-y-6">
                <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5">
                  <h2 className="font-display text-sm font-semibold text-[#171717] dark:text-[#F4F4F5] mb-3">
                    Upcoming deadlines
                  </h2>
                  {data.upcomingDeadlines.length === 0 ? (
                    <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">
                      No upcoming deadlines scheduled.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2A2D32]">
                      {data.upcomingDeadlines.map((item) => (
                        <li key={`${item.type}-${item.id}`} className="py-2.5 first:pt-0 last:pb-0">
                          <Link
                            to={`/projects/${item.project_id}`}
                            className="flex items-start justify-between gap-2 group"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#171717] dark:text-[#F4F4F5] group-hover:text-[#4F46E5] dark:group-hover:text-[#818CF8] truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-[#737373] dark:text-[#A1A1AA] truncate">
                                {item.project_name} · {item.type === 'project' ? 'Project' : 'Task'}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#737373] dark:text-[#A1A1AA] shrink-0">
                              <Calendar className="h-3 w-3" />
                              {formatShortDate(item.due_date)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-5">
                  <h2 className="font-display text-sm font-semibold text-[#171717] dark:text-[#F4F4F5] mb-3">
                    Recent project activity
                  </h2>
                  {data.recentActivity.length === 0 ? (
                    <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">
                      No messages or mentor feedback posted yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2A2D32]">
                      {data.recentActivity.map((act) => (
                        <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                          <Link to={`/projects/${act.project_id}`} className="block group">
                            <p className="text-xs font-medium text-[#171717] dark:text-[#F4F4F5] group-hover:text-[#4F46E5] dark:group-hover:text-[#818CF8]">
                              {act.actor_name} ·{' '}
                              <span className="font-normal text-[#737373] dark:text-[#A1A1AA]">
                                {act.project_name}
                              </span>
                            </p>
                            <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A1A1AA] line-clamp-2">
                              {act.summary}
                            </p>
                            <p className="mt-1 text-[11px] font-mono-tabular text-[#737373] dark:text-[#A1A1AA]">
                              {formatDateTime(act.created_at)}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppLayout>
  );
}
