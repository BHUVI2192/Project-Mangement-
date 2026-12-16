# TeamFlow REST API Reference

Base URL (local): `http://localhost:5000/api`

All protected endpoints require an `Authorization: Bearer <supabase_access_token>` header.

## Response Envelope

Success responses:
```json
{
  "success": true,
  "data": {}
}
```

Error responses:
```json
{
  "success": false,
  "message": "Human-readable error message"
}
```

---

## Health

- `GET /api/health` (Public)
  Returns `{ status, service, supabaseConfigured, missingEnvVars, timestamp }`.

## Profile

- `GET /api/profile` (Authenticated)
  Returns the authenticated user's profile (`id`, `full_name`, `avatar_url`, `role`).
- `PATCH /api/profile` (Authenticated)
  Body: `{ full_name?, avatar_url? }` (strictly rejects `role` or unknown fields with `400`).

## Dashboard

- `GET /api/dashboard` (Authenticated)
  Returns real computed `stats`, `projects` (with progress), `upcomingDeadlines`, and `recentActivity`.

## Projects

- `GET /api/projects` (Authenticated) — Lists projects the user belongs to.
- `POST /api/projects` (Student account only) — Creates project and owner membership atomically via `create_project_with_owner`.
- `GET /api/projects/:id` (Project member) — Returns project details, computed progress, and active invitations (for owners).
- `PATCH /api/projects/:id` (Project owner only) — Updates project fields or archives/restores status.
- `DELETE /api/projects/:id` (Project owner only) — Deletes the project and cascades child records.

## Team Members & Invitations

- `GET /api/projects/:id/members` (Project member) — Lists project members and mentors.
- `DELETE /api/projects/:id/members/:userId` (Project owner only) — Removes a non-owner member/mentor.
- `POST /api/projects/:id/invitations` (Project owner only) — Generates a one-time-displayed invitation code (`member` or `mentor`) and stores its SHA-256 hash.
- `DELETE /api/projects/:id/invitations/:invitationId` (Project owner only) — Revokes an invitation.
- `POST /api/projects/join` (Authenticated, rate-limited) — Validates and redeems an invitation code atomically via `join_project_with_invitation`.

## Tasks (Kanban)

- `GET /api/tasks/my` (Authenticated) — Lists tasks assigned to the authenticated user.
- `GET /api/projects/:id/tasks` (Project member) — Lists tasks ordered by `position`.
- `POST /api/projects/:id/tasks` (Owner or Student member) — Creates a task. Student members can only create tasks assigned to themselves or unassigned. Faculty mentors receive `403`.
- `PATCH /api/tasks/:taskId` (Owner or assigned Student member) — Updates fields, status, or Kanban `position`. Faculty mentors receive `403`.
- `DELETE /api/tasks/:taskId` (Owner or creator Student member) — Deletes a task.

## Discussions

- `GET /api/projects/:id/messages?page=1&limit=30` (Project member) — Returns chronological messages with pagination metadata.
- `POST /api/projects/:id/messages` (Project member) — Posts a message.
- `DELETE /api/messages/:messageId` (Message sender only) — Deletes caller's own message.

## Faculty Feedback

- `GET /api/projects/:id/feedback` (Project member) — Lists faculty feedback entries.
- `POST /api/projects/:id/feedback` (Faculty mentor of project only) — Submits feedback.
- `PATCH /api/feedback/:feedbackId` (Author faculty mentor only) — Edits feedback.
- `DELETE /api/feedback/:feedbackId` (Author faculty mentor only) — Deletes feedback.
