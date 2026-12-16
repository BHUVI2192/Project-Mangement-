import { supabase } from '../lib/supabase';
import type {
  DashboardData,
  DiscussionMessage,
  FeedbackEntry,
  Project,
  ProjectInvitation,
  ProjectMember,
  Task,
  TaskPriority,
  TaskStatus,
  UserProfile,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const { requireAuth = true, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Content-Type') && rest.body) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (requireAuth) {
    const token = await getAccessToken();
    if (!token) {
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
  });

  let payload: { success: boolean; data?: T; message?: string };
  try {
    payload = (await response.json()) as { success: boolean; data?: T; message?: string };
  } catch {
    throw new ApiError('Received an invalid response from the server.', response.status);
  }

  if (!response.ok || !payload.success) {
    throw new ApiError(
      payload.message || `Request failed with status ${response.status}`,
      response.status
    );
  }

  return payload.data as T;
}

export const apiClient = {
  getHealth: () =>
    apiRequest<{
      status: string;
      supabaseConfigured: boolean;
      missingEnvVars: string[];
    }>('/health', { requireAuth: false }),

  getProfile: () => apiRequest<UserProfile>('/profile'),

  updateProfile: (data: { full_name?: string; avatar_url?: string | null }) =>
    apiRequest<UserProfile>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getDashboard: () => apiRequest<DashboardData>('/dashboard'),

  listProjects: () => apiRequest<Project[]>('/projects'),

  createProject: (data: {
    name: string;
    description: string;
    subject: string;
    start_date: string;
    deadline: string;
  }) =>
    apiRequest<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getProject: (projectId: string) => apiRequest<Project>(`/projects/${projectId}`),

  updateProject: (
    projectId: string,
    data: {
      name?: string;
      description?: string;
      subject?: string;
      start_date?: string;
      deadline?: string;
      status?: 'active' | 'archived';
    }
  ) =>
    apiRequest<Project>(`/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteProject: (projectId: string) =>
    apiRequest<{ deleted: boolean }>(`/projects/${projectId}`, {
      method: 'DELETE',
    }),

  listMembers: (projectId: string) =>
    apiRequest<ProjectMember[]>(`/projects/${projectId}/members`),

  removeMember: (projectId: string, userId: string) =>
    apiRequest<{ removed: boolean }>(`/projects/${projectId}/members/${userId}`, {
      method: 'DELETE',
    }),

  createInvitation: (
    projectId: string,
    data: { invited_role: 'member' | 'mentor'; expires_in_days?: number }
  ) =>
    apiRequest<{ invitation: ProjectInvitation; code: string }>(
      `/projects/${projectId}/invitations`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  revokeInvitation: (projectId: string, invitationId: string) =>
    apiRequest<ProjectInvitation>(
      `/projects/${projectId}/invitations/${invitationId}`,
      {
        method: 'DELETE',
      }
    ),

  joinProject: (code: string) =>
    apiRequest<{ project_id: string; member_role: string }>('/projects/join', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  listTasks: (projectId: string) => apiRequest<Task[]>(`/projects/${projectId}/tasks`),

  listMyTasks: () => apiRequest<Task[]>('/tasks/my'),

  createTask: (
    projectId: string,
    data: {
      title: string;
      description: string;
      assigned_to?: string | null;
      priority: TaskPriority;
      status: TaskStatus;
      due_date?: string | null;
    }
  ) =>
    apiRequest<Task>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateTask: (
    taskId: string,
    data: {
      title?: string;
      description?: string;
      assigned_to?: string | null;
      priority?: TaskPriority;
      status?: TaskStatus;
      position?: number;
      due_date?: string | null;
    }
  ) =>
    apiRequest<Task>(`/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteTask: (taskId: string) =>
    apiRequest<{ deleted: boolean }>(`/tasks/${taskId}`, {
      method: 'DELETE',
    }),

  listMessages: (projectId: string, page = 1, limit = 30) =>
    apiRequest<{
      items: DiscussionMessage[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/projects/${projectId}/messages?page=${page}&limit=${limit}`),

  createMessage: (projectId: string, content: string) =>
    apiRequest<DiscussionMessage>(`/projects/${projectId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  deleteMessage: (messageId: string) =>
    apiRequest<{ deleted: boolean }>(`/messages/${messageId}`, {
      method: 'DELETE',
    }),

  listFeedback: (projectId: string) =>
    apiRequest<FeedbackEntry[]>(`/projects/${projectId}/feedback`),

  createFeedback: (projectId: string, content: string) =>
    apiRequest<FeedbackEntry>(`/projects/${projectId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  updateFeedback: (feedbackId: string, content: string) =>
    apiRequest<FeedbackEntry>(`/feedback/${feedbackId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }),

  deleteFeedback: (feedbackId: string) =>
    apiRequest<{ deleted: boolean }>(`/feedback/${feedbackId}`, {
      method: 'DELETE',
    }),
};
