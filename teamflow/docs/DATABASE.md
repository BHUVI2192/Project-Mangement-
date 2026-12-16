# TeamFlow Database Architecture

Schema migration: `supabase/migrations/001_initial_schema.sql`

## Entity Relationships

1. **`profiles`** (`id` -> `auth.users.id`)
   - Stores `full_name`, `avatar_url`, and immutable `role` (`student` or `faculty`).
   - Created automatically via `on_auth_user_created` trigger when a user signs up in Supabase Auth.
   - Protected by `trg_prevent_profile_role_change` so `role` cannot be escalated via updates.

2. **`projects`** (`owner_id` -> `profiles.id`)
   - Stores `name`, `description`, `subject`, `start_date`, `deadline` (`deadline >= start_date`), and `status` (`active` or `archived`).

3. **`project_members`** (`project_id` -> `projects.id`, `user_id` -> `profiles.id`)
   - Composite unique constraint `(project_id, user_id)` prevents duplicate memberships.
   - `member_role` is `owner`, `member`, or `mentor`.

4. **`tasks`** (`project_id` -> `projects.id`, `created_by` -> `profiles.id`, `assigned_to` -> `profiles.id`)
   - `priority`: `low | medium | high`
   - `status`: `todo | in_progress | done`
   - `position`: integer ordering within a Kanban column.
   - Trigger `trg_validate_task_assignee` prevents assigning tasks to faculty mentors or non-members.

5. **`invitations`** (`project_id` -> `projects.id`, `created_by` -> `profiles.id`)
   - Stores `code_hash` (SHA-256 hex digest of the generated code), `invited_role` (`member` or `mentor`), `expires_at`, and `revoked_at`.

6. **`messages`** (`project_id` -> `projects.id`, `sender_id` -> `profiles.id`)
   - Project-scoped chronological discussion messages.

7. **`feedback`** (`project_id` -> `projects.id`, `faculty_id` -> `profiles.id`)
   - Mentor guidance notes authored strictly by users whose `project_members.member_role = 'mentor'`.

## Avoiding Recursive RLS on `project_members`

If an RLS policy on `project_members` ran `SELECT ... FROM project_members`, PostgreSQL would trigger infinite recursion. TeamFlow avoids this cleanly using `SECURITY DEFINER` SQL helper functions with `SET search_path = public`:

- `public.is_project_member(p_project_id, p_user_id)`
- `public.get_project_member_role(p_project_id, p_user_id)`
- `public.is_project_owner(p_project_id, p_user_id)`
- `public.shares_project_with(p_other_user_id, p_current_user_id)`

## Atomic RPC Transactions

- `public.create_project_with_owner(...)` creates the `projects` row and `owner` row in `project_members` in a single transaction.
- `public.join_project_with_invitation(p_code_hash)` locks the active invitation row (`FOR UPDATE`), verifies expiration, revocation, project status, and account role compatibility (`student` for `member`, `faculty` for `mentor`), rejects duplicates, and inserts the `project_members` row atomically.
