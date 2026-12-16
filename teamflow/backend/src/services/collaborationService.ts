import type { SupabaseClient } from '@supabase/supabase-js';
import type { MemberRole } from '../types/index.js';
import { AppError } from '../utils/AppError.js';

export async function listProjectMessages(
  supabase: SupabaseClient,
  projectId: string,
  page: number,
  limit: number
) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await supabase
    .from('messages')
    .select('id, project_id, sender_id, content, created_at, sender:sender_id(id, full_name, avatar_url, role)', {
      count: 'exact',
    })
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
    .range(from, to);

  if (error) {
    throw new AppError('Failed to load project messages', 500);
  }

  const total = count ?? 0;
  return {
    items: data || [],
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createProjectMessage(
  supabase: SupabaseClient,
  projectId: string,
  senderId: string,
  content: string
) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      project_id: projectId,
      sender_id: senderId,
      content,
    })
    .select('id, project_id, sender_id, content, created_at, sender:sender_id(id, full_name, avatar_url, role)')
    .single();

  if (error || !data) {
    throw new AppError('Failed to post message', 500);
  }

  return data;
}

export async function deleteProjectMessage(
  supabase: SupabaseClient,
  messageId: string,
  userId: string
) {
  const { data: existing, error: fetchError } = await supabase
    .from('messages')
    .select('id, sender_id')
    .eq('id', messageId)
    .maybeSingle();

  if (fetchError) {
    throw new AppError('Failed to verify message', 500);
  }

  if (!existing) {
    throw new AppError('Message not found or access denied', 404);
  }

  if (existing.sender_id !== userId) {
    throw new AppError('You can only delete your own messages', 403);
  }

  const { error } = await supabase.from('messages').delete().eq('id', messageId);
  if (error) {
    throw new AppError('Failed to delete message', 500);
  }
}

export async function listProjectFeedback(supabase: SupabaseClient, projectId: string) {
  const { data, error } = await supabase
    .from('feedback')
    .select(
      'id, project_id, faculty_id, content, created_at, updated_at, faculty:faculty_id(id, full_name, avatar_url, role)'
    )
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError('Failed to load faculty feedback', 500);
  }

  return data || [];
}

export async function createProjectFeedback(
  supabase: SupabaseClient,
  projectId: string,
  facultyId: string,
  memberRole: MemberRole,
  content: string
) {
  if (memberRole !== 'mentor') {
    throw new AppError('Only faculty mentors assigned to this project can submit feedback', 403);
  }

  const { data, error } = await supabase
    .from('feedback')
    .insert({
      project_id: projectId,
      faculty_id: facultyId,
      content,
    })
    .select(
      'id, project_id, faculty_id, content, created_at, updated_at, faculty:faculty_id(id, full_name, avatar_url, role)'
    )
    .single();

  if (error || !data) {
    throw new AppError('Failed to submit feedback', 500);
  }

  return data;
}

export async function updateProjectFeedback(
  supabase: SupabaseClient,
  feedbackId: string,
  userId: string,
  content: string
) {
  const { data: existing, error: fetchError } = await supabase
    .from('feedback')
    .select('id, project_id, faculty_id')
    .eq('id', feedbackId)
    .maybeSingle();

  if (fetchError) {
    throw new AppError('Failed to locate feedback entry', 500);
  }

  if (!existing) {
    throw new AppError('Feedback entry not found or access denied', 404);
  }

  if (existing.faculty_id !== userId) {
    throw new AppError('You can only edit your own feedback', 403);
  }

  const { data, error } = await supabase
    .from('feedback')
    .update({ content })
    .eq('id', feedbackId)
    .select(
      'id, project_id, faculty_id, content, created_at, updated_at, faculty:faculty_id(id, full_name, avatar_url, role)'
    )
    .single();

  if (error || !data) {
    throw new AppError('Failed to update feedback', 500);
  }

  return data;
}

export async function deleteProjectFeedback(
  supabase: SupabaseClient,
  feedbackId: string,
  userId: string
) {
  const { data: existing, error: fetchError } = await supabase
    .from('feedback')
    .select('id, faculty_id')
    .eq('id', feedbackId)
    .maybeSingle();

  if (fetchError) {
    throw new AppError('Failed to locate feedback entry', 500);
  }

  if (!existing) {
    throw new AppError('Feedback entry not found or access denied', 404);
  }

  if (existing.faculty_id !== userId) {
    throw new AppError('You can only delete your own feedback', 403);
  }

  const { error } = await supabase.from('feedback').delete().eq('id', feedbackId);
  if (error) {
    throw new AppError('Failed to delete feedback', 500);
  }
}
