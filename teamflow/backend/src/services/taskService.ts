import type { SupabaseClient } from '@supabase/supabase-js';
import type { MemberRole, TaskPriority, TaskStatus, UserProfile } from '../types/index.js';
import { AppError } from '../utils/AppError.js';

export async function listProjectTasks(supabase: SupabaseClient, projectId: string) {
  const { data, error } = await supabase
    .from('tasks')
    .select(
      '*, assignee:assigned_to(id, full_name, avatar_url, role), creator:created_by(id, full_name, avatar_url)'
    )
    .eq('project_id', projectId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new AppError('Failed to fetch project tasks', 500);
  }

  return data || [];
}

export async function listAssignedTasksForUser(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*, projects(id, name, subject, status)')
    .eq('assigned_to', userId)
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError('Failed to fetch your assigned tasks', 500);
  }

  return (data || []).map((row) => {
    const project = Array.isArray(row.projects) ? row.projects[0] : row.projects;
    return {
      ...row,
      project,
    };
  });
}

async function verifyStudentAssignee(
  supabase: SupabaseClient,
  projectId: string,
  assigneeId: string
): Promise<void> {
  const { data: membership, error } = await supabase
    .from('project_members')
    .select('member_role')
    .eq('project_id', projectId)
    .eq('user_id', assigneeId)
    .maybeSingle();

  if (error) {
    throw new AppError('Unable to verify task assignee', 500);
  }

  if (!membership || !['owner', 'member'].includes(membership.member_role)) {
    throw new AppError(
      'Tasks can only be assigned to student members of this project',
      400
    );
  }
}

export async function createTask(
  supabase: SupabaseClient,
  projectId: string,
  user: UserProfile,
  memberRole: MemberRole,
  input: {
    title: string;
    description: string;
    assigned_to?: string | null;
    priority: TaskPriority;
    status: TaskStatus;
    due_date?: string | null;
  }
) {
  if (memberRole === 'mentor') {
    throw new AppError('Faculty mentors have read-only access to the task board', 403);
  }

  const targetAssignee = input.assigned_to ?? null;

  if (memberRole === 'member') {
    if (targetAssignee !== null && targetAssignee !== user.id) {
      throw new AppError('Student team members can only create tasks for themselves', 403);
    }
  } else if (targetAssignee) {
    await verifyStudentAssignee(supabase, projectId, targetAssignee);
  }

  const { data: lastInColumn } = await supabase
    .from('tasks')
    .select('position')
    .eq('project_id', projectId)
    .eq('status', input.status)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextPosition = lastInColumn ? lastInColumn.position + 1 : 0;

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      project_id: projectId,
      created_by: user.id,
      assigned_to: targetAssignee,
      title: input.title,
      description: input.description,
      priority: input.priority,
      status: input.status,
      position: nextPosition,
      due_date: input.due_date ?? null,
    })
    .select(
      '*, assignee:assigned_to(id, full_name, avatar_url, role), creator:created_by(id, full_name, avatar_url)'
    )
    .single();

  if (error || !data) {
    throw new AppError('Failed to create task', 500);
  }

  return data;
}

export async function updateTask(
  supabase: SupabaseClient,
  taskId: string,
  user: UserProfile,
  updates: {
    title?: string;
    description?: string;
    assigned_to?: string | null;
    priority?: TaskPriority;
    status?: TaskStatus;
    position?: number;
    due_date?: string | null;
  }
) {
  const { data: existingTask, error: taskError } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .maybeSingle();

  if (taskError) {
    throw new AppError('Failed to load task', 500);
  }

  if (!existingTask) {
    throw new AppError('Task not found or access denied', 404);
  }

  const { data: membership, error: memberError } = await supabase
    .from('project_members')
    .select('member_role')
    .eq('project_id', existingTask.project_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (memberError || !membership) {
    throw new AppError('You do not have access to this project', 403);
  }

  const memberRole = membership.member_role as MemberRole;
  if (memberRole === 'mentor') {
    throw new AppError('Faculty mentors cannot modify student tasks', 403);
  }

  if (memberRole === 'member') {
    const ownsOrAssigned =
      existingTask.assigned_to === user.id || existingTask.created_by === user.id;
    if (!ownsOrAssigned) {
      throw new AppError('You can only update tasks assigned to you', 403);
    }

    if (
      updates.assigned_to !== undefined &&
      updates.assigned_to !== null &&
      updates.assigned_to !== user.id
    ) {
      throw new AppError('Only project owners can reassign tasks to other teammates', 403);
    }
  } else if (updates.assigned_to) {
    await verifyStudentAssignee(supabase, existingTask.project_id, updates.assigned_to);
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .select(
      '*, assignee:assigned_to(id, full_name, avatar_url, role), creator:created_by(id, full_name, avatar_url)'
    )
    .single();

  if (error || !data) {
    throw new AppError('Failed to update task', 500);
  }

  return data;
}

export async function deleteTask(
  supabase: SupabaseClient,
  taskId: string,
  user: UserProfile
) {
  const { data: existingTask, error: taskError } = await supabase
    .from('tasks')
    .select('id, project_id, created_by, assigned_to')
    .eq('id', taskId)
    .maybeSingle();

  if (taskError) {
    throw new AppError('Failed to load task', 500);
  }

  if (!existingTask) {
    throw new AppError('Task not found or access denied', 404);
  }

  const { data: membership, error: memberError } = await supabase
    .from('project_members')
    .select('member_role')
    .eq('project_id', existingTask.project_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (memberError || !membership) {
    throw new AppError('You do not have access to this project', 403);
  }

  const memberRole = membership.member_role as MemberRole;
  if (memberRole === 'mentor') {
    throw new AppError('Faculty mentors cannot delete student tasks', 403);
  }

  if (
    memberRole === 'member' &&
    (existingTask.created_by !== user.id ||
      (existingTask.assigned_to !== null && existingTask.assigned_to !== user.id))
  ) {
    throw new AppError('You can only delete tasks you created for yourself', 403);
  }

  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) {
    throw new AppError('Failed to delete task', 500);
  }
}
