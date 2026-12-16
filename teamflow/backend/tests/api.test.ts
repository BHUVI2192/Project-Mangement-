import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createApp } from '../src/app.js';

const STUDENT_OWNER_ID = '11111111-1111-4111-8111-111111111111';
const STUDENT_MEMBER_ID = '22222222-2222-4222-8222-222222222222';
const FACULTY_MENTOR_ID = '33333333-3333-4333-8333-333333333333';
const OUTSIDER_STUDENT_ID = '44444444-4444-4444-8444-444444444444';
const PROJECT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const TASK_ASSIGNED_TO_MEMBER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const TASK_ASSIGNED_TO_OWNER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

interface TestUserRecord {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: 'student' | 'faculty';
  created_at: string;
  updated_at: string;
}

const USERS: Record<string, TestUserRecord> = {
  'token-owner': {
    id: STUDENT_OWNER_ID,
    full_name: 'Aarav Patel',
    avatar_url: null,
    role: 'student',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  'token-member': {
    id: STUDENT_MEMBER_ID,
    full_name: 'Maya Lin',
    avatar_url: null,
    role: 'student',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  'token-mentor': {
    id: FACULTY_MENTOR_ID,
    full_name: 'Dr. Elena Rostova',
    avatar_url: null,
    role: 'faculty',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  'token-outsider': {
    id: OUTSIDER_STUDENT_ID,
    full_name: 'Noah Outsider',
    avatar_url: null,
    role: 'student',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
};

const MEMBERSHIPS: Array<{ project_id: string; user_id: string; member_role: string }> = [
  { project_id: PROJECT_ID, user_id: STUDENT_OWNER_ID, member_role: 'owner' },
  { project_id: PROJECT_ID, user_id: STUDENT_MEMBER_ID, member_role: 'member' },
  { project_id: PROJECT_ID, user_id: FACULTY_MENTOR_ID, member_role: 'mentor' },
];

const TASKS: Array<Record<string, unknown>> = [
  {
    id: TASK_ASSIGNED_TO_MEMBER_ID,
    project_id: PROJECT_ID,
    created_by: STUDENT_OWNER_ID,
    assigned_to: STUDENT_MEMBER_ID,
    title: 'Design database schema',
    description: 'Draft SQL tables',
    priority: 'high',
    status: 'todo',
    position: 0,
    due_date: '2026-05-01',
    created_at: '2026-01-02T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
  },
  {
    id: TASK_ASSIGNED_TO_OWNER_ID,
    project_id: PROJECT_ID,
    created_by: STUDENT_OWNER_ID,
    assigned_to: STUDENT_OWNER_ID,
    title: 'Configure REST API',
    description: 'Express routes',
    priority: 'medium',
    status: 'in_progress',
    position: 0,
    due_date: '2026-05-02',
    created_at: '2026-01-02T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
  },
];

function createStubSupabase(accessToken: string): SupabaseClient {
  const activeUser = USERS[accessToken] ?? null;

  class QueryBuilder {
    private table: string;
    private filters: Array<{ col: string; val: unknown }> = [];
    private pendingOp: 'select' | 'insert' | 'update' | 'delete' = 'select';
    private payload: Record<string, unknown> | null = null;

    constructor(table: string) {
      this.table = table;
    }

    select(_cols?: string) {
      return this;
    }

    insert(data: Record<string, unknown>) {
      this.pendingOp = 'insert';
      this.payload = data;
      return this;
    }

    update(data: Record<string, unknown>) {
      this.pendingOp = 'update';
      this.payload = data;
      return this;
    }

    delete() {
      this.pendingOp = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push({ col, val });
      return this;
    }

    in(_col: string, _vals: unknown[]) {
      return this;
    }

    is(_col: string, _val: unknown) {
      return this;
    }

    order(_col: string, _opts?: unknown) {
      return this;
    }

    limit(_n: number) {
      return this;
    }

    private resolveRow() {
      if (this.table === 'profiles') {
        const idFilter = this.filters.find((f) => f.col === 'id')?.val;
        const found = Object.values(USERS).find((u) => u.id === idFilter) || null;
        if (this.pendingOp === 'update' && found && this.payload) {
          return { ...found, ...this.payload };
        }
        return found;
      }

      if (this.table === 'project_members') {
        const pid = this.filters.find((f) => f.col === 'project_id')?.val;
        const uid = this.filters.find((f) => f.col === 'user_id')?.val;
        return MEMBERSHIPS.find((m) => m.project_id === pid && m.user_id === uid) || null;
      }

      if (this.table === 'projects') {
        const pid = this.filters.find((f) => f.col === 'id')?.val;
        if (pid === PROJECT_ID) {
          return {
            id: PROJECT_ID,
            owner_id: STUDENT_OWNER_ID,
            name: 'Capstone Scheduler',
            description: 'Smart academic planner',
            subject: 'CS-301',
            start_date: '2026-01-10',
            deadline: '2026-05-15',
            status: 'active',
            created_at: '2026-01-10T00:00:00Z',
            updated_at: '2026-01-10T00:00:00Z',
          };
        }
        return null;
      }

      if (this.table === 'tasks') {
        if (this.pendingOp === 'insert' && this.payload) {
          return {
            id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
            ...this.payload,
            created_at: '2026-01-03T00:00:00Z',
            updated_at: '2026-01-03T00:00:00Z',
          };
        }
        const idFilter = this.filters.find((f) => f.col === 'id')?.val;
        const found = TASKS.find((t) => t.id === idFilter) || null;
        if (this.pendingOp === 'update' && found && this.payload) {
          return { ...found, ...this.payload };
        }
        return found;
      }

      if (this.table === 'invitations' && this.pendingOp === 'insert' && this.payload) {
        return {
          id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
          project_id: this.payload.project_id,
          invited_role: this.payload.invited_role,
          expires_at: this.payload.expires_at,
          revoked_at: null,
          created_at: '2026-01-03T00:00:00Z',
        };
      }

      if (this.table === 'feedback' && this.pendingOp === 'insert' && this.payload) {
        return {
          id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
          ...this.payload,
          created_at: '2026-01-03T00:00:00Z',
          updated_at: '2026-01-03T00:00:00Z',
        };
      }

      return null;
    }

    async single() {
      const data = this.resolveRow();
      return { data, error: data ? null : { message: 'Not found' } };
    }

    async maybeSingle() {
      const data = this.resolveRow();
      return { data, error: null };
    }

    then(resolve: (value: { data: unknown; error: null }) => void) {
      if (this.pendingOp === 'delete') {
        resolve({ data: null, error: null });
        return;
      }
      if (this.table === 'tasks') {
        resolve({ data: TASKS, error: null });
        return;
      }
      resolve({ data: [], error: null });
    }
  }

  return {
    auth: {
      getUser: async () =>
        activeUser
          ? { data: { user: { id: activeUser.id } }, error: null }
          : { data: { user: null }, error: { message: 'Invalid token' } },
    },
    from: (table: string) => new QueryBuilder(table),
    rpc: async (fn: string, params: Record<string, unknown>) => {
      if (fn === 'create_project_with_owner') {
        return {
          data: {
            id: PROJECT_ID,
            owner_id: activeUser?.id,
            name: params.p_name,
            description: params.p_description,
            subject: params.p_subject,
            start_date: params.p_start_date,
            deadline: params.p_deadline,
            status: 'active',
          },
          error: null,
        };
      }
      return { data: null, error: { message: 'Unsupported RPC in stub' } };
    },
  } as unknown as SupabaseClient;
}

async function withServer(run: (baseUrl: string) => Promise<void>) {
  const app = createApp({
    authDeps: {
      isConfigured: () => true,
      createClientForToken: createStubSupabase,
    },
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('GET /api/health returns structured success response', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { success: boolean; data: { status: string } };
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'ok');
  });
});

test('Authentication middleware rejects missing and invalid tokens with 401', async () => {
  await withServer(async (baseUrl) => {
    const resNoAuth = await fetch(`${baseUrl}/api/profile`);
    assert.equal(resNoAuth.status, 401);
    const bodyNoAuth = (await resNoAuth.json()) as { success: boolean; message: string };
    assert.equal(bodyNoAuth.success, false);

    const resBadToken = await fetch(`${baseUrl}/api/profile`, {
      headers: { Authorization: 'Bearer invalid-token' },
    });
    assert.equal(resBadToken.status, 401);
  });
});

test('PATCH /api/profile rejects role escalation attempts via strict Zod validation', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-owner',
      },
      body: JSON.stringify({ full_name: 'Aarav Updated', role: 'faculty' }),
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { success: boolean };
    assert.equal(body.success, false);
  });
});

test('Faculty accounts cannot create projects (403) while student accounts can (201)', async () => {
  await withServer(async (baseUrl) => {
    const payload = {
      name: 'Distributed Systems Lab',
      description: 'Raft consensus project',
      subject: 'CS-402',
      start_date: '2026-01-15',
      deadline: '2026-05-20',
    };

    const facultyRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-mentor',
      },
      body: JSON.stringify(payload),
    });
    assert.equal(facultyRes.status, 403);

    const studentRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-owner',
      },
      body: JSON.stringify(payload),
    });
    assert.equal(studentRes.status, 201);
  });
});

test('Cross-project access is blocked for non-members (403)', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/projects/${PROJECT_ID}`, {
      headers: { Authorization: 'Bearer token-outsider' },
    });
    assert.equal(res.status, 403);
  });
});

test('Faculty mentors have read-only access to tasks and cannot mutate them (403)', async () => {
  await withServer(async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/projects/${PROJECT_ID}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-mentor',
      },
      body: JSON.stringify({ title: 'Unauthorized faculty task' }),
    });
    assert.equal(createRes.status, 403);

    const patchRes = await fetch(`${baseUrl}/api/tasks/${TASK_ASSIGNED_TO_MEMBER_ID}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-mentor',
      },
      body: JSON.stringify({ status: 'done' }),
    });
    assert.equal(patchRes.status, 403);
  });
});

test('Student members can update their own tasks (200) but cannot modify tasks assigned to others (403)', async () => {
  await withServer(async (baseUrl) => {
    const ownTaskRes = await fetch(`${baseUrl}/api/tasks/${TASK_ASSIGNED_TO_MEMBER_ID}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-member',
      },
      body: JSON.stringify({ status: 'in_progress' }),
    });
    assert.equal(ownTaskRes.status, 200);

    const otherTaskRes = await fetch(`${baseUrl}/api/tasks/${TASK_ASSIGNED_TO_OWNER_ID}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-member',
      },
      body: JSON.stringify({ status: 'done' }),
    });
    assert.equal(otherTaskRes.status, 403);
  });
});

test('Project owner can generate invitation codes and only faculty mentors can submit feedback', async () => {
  await withServer(async (baseUrl) => {
    const inviteRes = await fetch(`${baseUrl}/api/projects/${PROJECT_ID}/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-owner',
      },
      body: JSON.stringify({ invited_role: 'mentor', expires_in_days: 7 }),
    });
    assert.equal(inviteRes.status, 201);
    const inviteBody = (await inviteRes.json()) as {
      success: boolean;
      data: { code: string; invitation: { invited_role: string } };
    };
    assert.match(inviteBody.data.code, /^TF-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    assert.equal(inviteBody.data.invitation.invited_role, 'mentor');

    const studentFeedbackRes = await fetch(`${baseUrl}/api/projects/${PROJECT_ID}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-owner',
      },
      body: JSON.stringify({ content: 'Students cannot post faculty feedback' }),
    });
    assert.equal(studentFeedbackRes.status, 403);

    const mentorFeedbackRes = await fetch(`${baseUrl}/api/projects/${PROJECT_ID}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-mentor',
      },
      body: JSON.stringify({ content: 'Strong schema design. Add indexes on due_date.' }),
    });
    assert.equal(mentorFeedbackRes.status, 201);
  });
});
