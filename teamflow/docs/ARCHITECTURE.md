# TeamFlow System Architecture

## Design Goals

TeamFlow is structured so third-semester engineering students can trace every request cleanly from browser UI -> REST API -> PostgreSQL RLS without hidden magic.

## Frontend Layer (`frontend/src/`)

- `pages/`: Screen-level components mapped 1:1 to React Router paths.
- `layouts/`: `AuthLayout` for public auth screens and `AppLayout` for the shared authenticated workspace (sidebar, breadcrumbs, theme switch).
- `components/`: Focused interactive modules (`KanbanBoard`, `ProjectOverviewTab`, `ProjectMembersTab`, `ProjectDiscussionsTab`, `ProjectFeedbackTab`, `ConfirmDialog`).
- `contexts/`: `AuthContext` (Supabase session + profile), `ThemeContext` (light/dark), `ToastContext` (accessible notifications).
- `services/apiClient.ts`: Single typed wrapper around `fetch` that attaches the Supabase JWT access token to every API call.
- `utils/projectMetrics.ts`: Pure, unit-tested business math (progress percentage, overdue status, Kanban column reordering).

## Backend Layer (`backend/src/`)

- `config/`: Environment variable validation and request-scoped Supabase client factory (`createUserSupabaseClient(token)`).
- `middleware/`:
  - `auth.ts`: Verifies the Bearer JWT via `supabase.auth.getUser(token)` and loads `req.user` from `profiles`.
  - `authorize.ts`: Checks account role (`student` vs `faculty`) and project membership (`owner`, `member`, `mentor`).
  - `validate.ts`: Runs Zod schemas on `params`, `query`, and `body`.
  - `rateLimiter.ts`: Throttles repeated invitation join attempts.
  - `errorHandler.ts`: Converts `AppError` and unexpected errors into consistent `{ success: false, message }` JSON responses.
- `routes/` -> `controllers/` -> `services/`: Clean separation between HTTP routing, request/response handling, and Supabase queries.

## Defense-in-Depth Security Model

1. **No Service Role Key in Routine CRUD**: Every backend query executes inside a Supabase client initialized with the caller's own Bearer JWT, so PostgreSQL Row-Level Security remains active on every query.
2. **Never Trust Client-Supplied IDs or Roles**: `req.user.id` and `req.user.role` always come from verifying the JWT and reading `profiles` on the server—never from `req.body`.
3. **Immutable Account Roles**: `PATCH /api/profile` uses a strict Zod schema rejecting `role`, and PostgreSQL enforces `trg_prevent_profile_role_change`.
