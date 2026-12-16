import type { Request } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';

export type AccountRole = 'student' | 'faculty';
export type MemberRole = 'owner' | 'member' | 'mentor';
export type ProjectStatus = 'active' | 'archived';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface UserProfile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: AccountRole;
  created_at: string;
  updated_at: string;
}

export interface ProjectRecord {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  subject: string;
  start_date: string;
  deadline: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface TaskRecord {
  id: string;
  project_id: string;
  created_by: string;
  assigned_to: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  position: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  accessToken?: string;
  supabase?: SupabaseClient;
  memberRole?: MemberRole;
}
