import type { SupabaseClient } from '@supabase/supabase-js';
import type { MemberRole, ProjectRecord, TaskRecord, UserProfile } from '../types/index.js';
import { AppError } from '../utils/AppError.js';
import { generateInvitationCode, hashInvitationCode } from '../utils/invitationCode.js';
import { calculateProjectProgress } from '../utils/projectCalculations.js';

export async function getDashboardSummary(supabase: SupabaseClient, user: UserProfile) {
  const { data: memberships, error: membershipError } = await supabase
    .from('project_members')
    .select('project_id, member_role, projects(*)')
    .eq('user_id', user.id);

  if (membershipError) {
    throw new AppError('Failed to load project memberships', 500);
  }

  const projectRows: Array<{ project: ProjectRecord; memberRole: MemberRole }> = [];
  for (const row of memberships || []) {
    const project = Array.isArray(row.projects) ? row.projects[0] : row.projects;
    if (project) {
      projectRows.push({
        project: project as ProjectRecord,
        memberRole: row.member_role as MemberRole,
      });
    }
  }

  const projectIds = projectRows.map((r) => r.project.id);
  let allTasks: TaskRecord[] = [];
  let recentMessages: Array<{
    id: string;
    project_id: string;
    content: string;
    created_at: string;
    profiles: { full_name: string } | { full_name: string }[] | null;
  }> = [];
  let recentFeedback: Array<{
    id: string;
    project_id: string;
    content: string;
    created_at: string;
    profiles: { full_name: string } | { full_name: string }[] | null;
  }> = [];

  if (projectIds.length > 0) {
    const [tasksRes, messagesRes, feedbackRes] = await Promise.all([
      supabase
        .from('tasks')
        .select('*')
        .in('project_id', projectIds)
        .order('due_date', { ascending: true, nullsFirst: false }),
      supabase
        .from('messages')
        .select('id, project_id, content, created_at, profiles:sender_id(full_name)')
        .in('project_id', projectIds)
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('feedback')
        .select('id, project_id, content, created_at, profiles:faculty_id(full_name)')
        .in('project_id', projectIds)
        .order('created_at', { ascending: false })
        .limit(6),
    ]);

    if (tasksRes.error) {
      throw new AppError('Failed to load dashboard tasks', 500);
    }
    allTasks = (tasksRes.data || []) as TaskRecord[];
    recentMessages = (messagesRes.data || []) as typeof recentMessages;
    recentFeedback = (feedbackRes.data || []) as typeof recentFeedback;
  }

  const projectNameMap = new Map(projectRows.map((r) => [r.project.id, r.project.name]));

  const projectsWithProgress = projectRows.map(({ project, memberRole }) => {
    const projectTasks = allTasks.filter((t) => t.project_id === project.id);
    const progress = calculateProjectProgress(projectTasks);
    return {
      ...project,
      member_role: memberRole,
      progress,
    };
  });

  const activeProjects = projectsWithProgress.filter((p) => p.status === 'active');

  // For students, pending/completed task counts focus on tasks assigned to them if any, or project tasks
  const relevantTasks =
    user.role === 'student'
      ? allTasks.filter((t) => t.assigned_to === user.id || t.created_by === user.id)
      : allTasks;

  const pendingTaskCount = relevantTasks.filter((t) => t.status !== 'done').length;
  const completedTaskCount = relevantTasks.filter((t) => t.status === 'done').length;

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingDeadlines = [
    ...activeProjects
      .filter((p) => p.deadline >= todayIso)
      .map((p) => ({
        id: p.id,
        type: 'project' as const,
        title: p.name,
        project_id: p.id,
        project_name: p.name,
        due_date: p.deadline,
      })),
    ...relevantTasks
      .filter((t) => t.status !== 'done' && t.due_date)
      .map((t) => ({
        id: t.id,
        type: 'task' as const,
        title: t.title,
        project_id: t.project_id,
        project_name: projectNameMap.get(t.project_id) || 'Project',
        due_date: t.due_date as string,
      })),
  ]
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 6);

  const recentActivity = [
    ...recentMessages.map((m) => {
      const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      return {
        id: `msg-${m.id}`,
        type: 'message' as const,
        project_id: m.project_id,
        project_name: projectNameMap.get(m.project_id) || 'Project',
        actor_name: profile?.full_name || 'Team member',
        summary: m.content.length > 90 ? `${m.content.slice(0, 90)}...` : m.content,
        created_at: m.created_at,
      };
    }),
    ...recentFeedback.map((f) => {
      const profile = Array.isArray(f.profiles) ? f.profiles[0] : f.profiles;
      return {
        id: `fb-${f.id}`,
        type: 'feedback' as const,
        project_id: f.project_id,
        project_name: projectNameMap.get(f.project_id) || 'Project',
        actor_name: profile?.full_name || 'Faculty mentor',
        summary: f.content.length > 90 ? `${f.content.slice(0, 90)}...` : f.content,
        created_at: f.created_at,
      };
    }),
  ]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 8);

  return {
    stats: {
      activeProjectCount: activeProjects.length,
      totalProjectCount: projectsWithProgress.length,
      pendingTaskCount,
      completedTaskCount,
    },
    projects: projectsWithProgress,
    upcomingDeadlines,
    recentActivity,
  };
}

export async function listUserProjects(supabase: SupabaseClient, userId: string) {
  const { data: memberships, error } = await supabase
    .from('project_members')
    .select('project_id, member_role, projects(*)')
    .eq('user_id', userId);

  if (error) {
    throw new AppError('Failed to fetch projects', 500);
  }

  const items: Array<{ project: ProjectRecord; memberRole: MemberRole }> = [];
  for (const row of memberships || []) {
    const project = Array.isArray(row.projects) ? row.projects[0] : row.projects;
    if (project) {
      items.push({ project: project as ProjectRecord, memberRole: row.member_role as MemberRole });
    }
  }

  const projectIds = items.map((i) => i.project.id);
  let tasks: TaskRecord[] = [];
  let memberCounts = new Map<string, number>();

  if (projectIds.length > 0) {
    const [tasksRes, membersRes] = await Promise.all([
      supabase.from('tasks').select('id, project_id, status, due_date').in('project_id', projectIds),
      supabase.from('project_members').select('project_id').in('project_id', projectIds),
    ]);

    if (!tasksRes.error && tasksRes.data) {
      tasks = tasksRes.data as TaskRecord[];
    }
    if (!membersRes.error && membersRes.data) {
      for (const m of membersRes.data) {
        memberCounts.set(m.project_id, (memberCounts.get(m.project_id) || 0) + 1);
      }
    }
  }

  return items
    .map(({ project, memberRole }) => ({
      ...project,
      member_role: memberRole,
      member_count: memberCounts.get(project.id) || 1,
      progress: calculateProjectProgress(tasks.filter((t) => t.project_id === project.id)),
    }))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function createProject(
  supabase: SupabaseClient,
  input: {
    name: string;
    description: string;
    subject: string;
    start_date: string;
    deadline: string;
  }
) {
  const { data, error } = await supabase.rpc('create_project_with_owner', {
    p_name: input.name,
    p_description: input.description,
    p_subject: input.subject,
    p_start_date: input.start_date,
    p_deadline: input.deadline,
  });

  if (error) {
    if (error.message.includes('ONLY_STUDENTS_CAN_CREATE_PROJECTS')) {
      throw new AppError('Only student accounts can create new projects', 403);
    }
    throw new AppError('Unable to create project', 500);
  }

  return data;
}

export async function getProjectDetails(
  supabase: SupabaseClient,
  projectId: string,
  memberRole: MemberRole
) {
  const [projectRes, tasksRes, invitationsRes] = await Promise.all([
    supabase.from('projects').select('*').eq('id', projectId).single(),
    supabase.from('tasks').select('id, status, due_date').eq('project_id', projectId),
    memberRole === 'owner'
      ? supabase
          .from('invitations')
          .select('id, project_id, invited_role, expires_at, revoked_at, created_at')
          .eq('project_id', projectId)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (projectRes.error || !projectRes.data) {
    throw new AppError('Project not found', 404);
  }

  const progress = calculateProjectProgress((tasksRes.data || []) as TaskRecord[]);

  return {
    ...projectRes.data,
    member_role: memberRole,
    progress,
    invitations: invitationsRes.data || [],
  };
}

export async function updateProject(
  supabase: SupabaseClient,
  projectId: string,
  updates: {
    name?: string;
    description?: string;
    subject?: string;
    start_date?: string;
    deadline?: string;
    status?: 'active' | 'archived';
  }
) {
  const { data: existing, error: fetchError } = await supabase
    .from('projects')
    .select('start_date, deadline')
    .eq('id', projectId)
    .single();

  if (fetchError || !existing) {
    throw new AppError('Project not found', 404);
  }

  const nextStart = updates.start_date ?? existing.start_date;
  const nextDeadline = updates.deadline ?? existing.deadline;
  if (nextDeadline < nextStart) {
    throw new AppError('Deadline must be on or after the start date', 400);
  }

  const { data, error } = await supabase
    .from('projects')
    .update(updates)
    .eq('id', projectId)
    .select('*')
    .single();

  if (error || !data) {
    throw new AppError('Failed to update project', 500);
  }

  return data;
}

export async function deleteProject(supabase: SupabaseClient, projectId: string) {
  const { error } = await supabase.from('projects').delete().eq('id', projectId);
  if (error) {
    throw new AppError('Failed to delete project', 500);
  }
}

export async function listProjectMembers(supabase: SupabaseClient, projectId: string) {
  const { data, error } = await supabase
    .from('project_members')
    .select('id, project_id, user_id, member_role, joined_at, profiles(id, full_name, avatar_url, role)')
    .eq('project_id', projectId)
    .order('joined_at', { ascending: true });

  if (error) {
    throw new AppError('Failed to fetch project members', 500);
  }

  return (data || []).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      project_id: row.project_id,
      user_id: row.user_id,
      member_role: row.member_role,
      joined_at: row.joined_at,
      profile,
    };
  });
}

export async function removeProjectMember(
  supabase: SupabaseClient,
  projectId: string,
  targetUserId: string,
  requesterId: string
) {
  if (targetUserId === requesterId) {
    throw new AppError('Project owners cannot remove themselves from the project', 400);
  }

  const { data: targetMembership, error: lookupError } = await supabase
    .from('project_members')
    .select('id, member_role')
    .eq('project_id', projectId)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (lookupError) {
    throw new AppError('Failed to look up project member', 500);
  }

  if (!targetMembership) {
    throw new AppError('Team member not found in this project', 404);
  }

  if (targetMembership.member_role === 'owner') {
    throw new AppError('The project owner cannot be removed', 400);
  }

  const { error } = await supabase
    .from('project_members')
    .delete()
    .eq('project_id', projectId)
    .eq('user_id', targetUserId);

  if (error) {
    throw new AppError('Failed to remove team member', 500);
  }
}

export async function createProjectInvitation(
  supabase: SupabaseClient,
  projectId: string,
  createdBy: string,
  invitedRole: 'member' | 'mentor',
  expiresInDays: number
) {
  const code = generateInvitationCode();
  const codeHash = hashInvitationCode(code);
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('invitations')
    .insert({
      project_id: projectId,
      code_hash: codeHash,
      invited_role: invitedRole,
      created_by: createdBy,
      expires_at: expiresAt,
    })
    .select('id, project_id, invited_role, expires_at, revoked_at, created_at')
    .single();

  if (error || !data) {
    throw new AppError('Failed to generate invitation code', 500);
  }

  return {
    invitation: data,
    code,
  };
}

export async function revokeProjectInvitation(
  supabase: SupabaseClient,
  projectId: string,
  invitationId: string
) {
  const { data, error } = await supabase
    .from('invitations')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', invitationId)
    .eq('project_id', projectId)
    .is('revoked_at', null)
    .select('id, project_id, invited_role, expires_at, revoked_at, created_at')
    .maybeSingle();

  if (error) {
    throw new AppError('Failed to revoke invitation', 500);
  }

  if (!data) {
    throw new AppError('Active invitation not found', 404);
  }

  return data;
}

export async function joinProjectWithCode(supabase: SupabaseClient, rawCode: string) {
  const codeHash = hashInvitationCode(rawCode);
  const { data, error } = await supabase.rpc('join_project_with_invitation', {
    p_code_hash: codeHash,
  });

  if (error) {
    const msg = error.message || '';
    if (msg.includes('INVALID_OR_EXPIRED_INVITATION')) {
      throw new AppError('Invitation code is invalid, revoked, or expired', 400);
    }
    if (msg.includes('STUDENT_ACCOUNT_REQUIRED')) {
      throw new AppError('This invitation code is only valid for Student accounts', 403);
    }
    if (msg.includes('FACULTY_ACCOUNT_REQUIRED')) {
      throw new AppError('This mentor invitation code is only valid for Faculty accounts', 403);
    }
    if (msg.includes('ALREADY_PROJECT_MEMBER')) {
      throw new AppError('You are already a member of this project', 409);
    }
    if (msg.includes('PROJECT_ARCHIVED_OR_UNAVAILABLE')) {
      throw new AppError('This project is archived and no longer accepting new members', 400);
    }
    throw new AppError('Unable to join project with this invitation code', 500);
  }

  return data;
}
