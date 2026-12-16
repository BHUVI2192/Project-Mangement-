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

export interface ProjectProgress {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  progressPercentage: number;
}

export interface Project {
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
  member_role?: MemberRole;
  member_count?: number;
  progress?: ProjectProgress;
  invitations?: ProjectInvitation[];
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  member_role: MemberRole;
  joined_at: string;
  profile: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    role: AccountRole;
  };
}

export interface ProjectInvitation {
  id: string;
  project_id: string;
  invited_role: 'member' | 'mentor';
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
}

export interface TaskPersonSummary {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role?: AccountRole;
}

export interface Task {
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
  assignee?: TaskPersonSummary | null;
  creator?: TaskPersonSummary | null;
  project?: {
    id: string;
    name: string;
    subject: string;
    status: ProjectStatus;
  };
}

export interface DiscussionMessage {
  id: string;
  project_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender: TaskPersonSummary;
}

export interface FeedbackEntry {
  id: string;
  project_id: string;
  faculty_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  faculty: TaskPersonSummary;
}

export interface DashboardData {
  stats: {
    activeProjectCount: number;
    totalProjectCount: number;
    pendingTaskCount: number;
    completedTaskCount: number;
  };
  projects: Project[];
  upcomingDeadlines: Array<{
    id: string;
    type: 'project' | 'task';
    title: string;
    project_id: string;
    project_name: string;
    due_date: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: 'message' | 'feedback';
    project_id: string;
    project_name: string;
    actor_name: string;
    summary: string;
    created_at: string;
  }>;
}
