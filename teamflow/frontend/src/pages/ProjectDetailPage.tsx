import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { KanbanBoard } from '../components/KanbanBoard';
import { ProjectDiscussionsTab } from '../components/ProjectDiscussionsTab';
import { ProjectFeedbackTab } from '../components/ProjectFeedbackTab';
import { ProjectMembersTab } from '../components/ProjectMembersTab';
import { ProjectOverviewTab } from '../components/ProjectOverviewTab';
import { SkeletonBlock } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { AppLayout } from '../layouts/AppLayout';
import { apiClient } from '../services/apiClient';
import type { MemberRole, Project, ProjectInvitation, ProjectMember, Task } from '../types';
import { formatShortDate } from '../utils/projectMetrics';

type TabKey = 'overview' | 'tasks' | 'members' | 'discussions' | 'feedback';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'members', label: 'Members' },
  { key: 'discussions', label: 'Discussions' },
  { key: 'feedback', label: 'Feedback' },
];

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile } = useAuth();

  const rawTab = searchParams.get('tab') as TabKey | null;
  const activeTab: TabKey =
    rawTab && TABS.some((t) => t.key === rawTab) ? rawTab : 'overview';

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [invitations, setInvitations] = useState<ProjectInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWorkspace = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [projectData, tasksData, membersData] = await Promise.all([
        apiClient.getProject(id),
        apiClient.listTasks(id),
        apiClient.listMembers(id),
      ]);
      setProject(projectData);
      setInvitations(projectData.invitations || []);
      setTasks(tasksData);
      setMembers(membersData);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load project workspace.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const setActiveTab = (tab: TabKey) => {
    setSearchParams({ tab });
  };

  const memberRole: MemberRole = project?.member_role || 'member';
  const currentUserId = profile?.id || '';

  return (
    <AppLayout
      title={project?.name || 'Project'}
      breadcrumbs={[
        { label: 'My Projects', to: '/projects' },
        { label: project?.name || 'Project' },
      ]}
    >
      {loading ? (
        <div className="space-y-6">
          <SkeletonBlock className="h-16 w-2/3" />
          <SkeletonBlock className="h-10 w-full" />
          <SkeletonBlock className="h-72 w-full" />
        </div>
      ) : error || !project ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-300"
        >
          {error || 'Project not found.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[#171717] dark:text-[#F4F4F5]">
                {project.name}
              </h1>
              <p className="mt-1 text-sm text-[#737373] dark:text-[#A1A1AA]">
                {project.subject} · Due {formatShortDate(project.deadline)} · Role:{' '}
                <span className="capitalize font-medium text-[#171717] dark:text-[#F4F4F5]">
                  {memberRole}
                </span>
                {project.status === 'archived' ? ' · Archived' : ''}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Project sections"
            className="border-b border-[#E5E7EB] dark:border-[#2A2D32] flex items-center gap-6 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-[#4F46E5] dark:border-[#818CF8] text-[#4F46E5] dark:text-[#818CF8]'
                      : 'border-transparent text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          <div role="tabpanel">
            {activeTab === 'overview' && (
              <ProjectOverviewTab
                project={project}
                tasks={tasks}
                memberRole={memberRole}
                onProjectUpdated={setProject}
              />
            )}

            {activeTab === 'tasks' && (
              <KanbanBoard
                projectId={project.id}
                tasks={tasks}
                members={members}
                currentUserId={currentUserId}
                memberRole={memberRole}
                onTasksChange={setTasks}
              />
            )}

            {activeTab === 'members' && (
              <ProjectMembersTab
                projectId={project.id}
                members={members}
                invitations={invitations}
                memberRole={memberRole}
                currentUserId={currentUserId}
                onMembersChange={setMembers}
                onInvitationsChange={setInvitations}
              />
            )}

            {activeTab === 'discussions' && (
              <ProjectDiscussionsTab
                projectId={project.id}
                currentUserId={currentUserId}
              />
            )}

            {activeTab === 'feedback' && (
              <ProjectFeedbackTab
                projectId={project.id}
                memberRole={memberRole}
                currentUserId={currentUserId}
              />
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
