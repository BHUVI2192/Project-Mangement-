# TeamFlow Student Engineering Guide

Welcome! This guide explains how TeamFlow works under the hood so you can read the codebase confidently, add new features, and debug issues like a full-stack engineer.

---

## 1. How the Frontend Communicates with the Backend

In React, components should not talk directly to your database with raw SQL. Instead, the frontend sends **HTTP requests** (REST API calls) to our Express backend.

1. All API calls live in one file: `frontend/src/services/apiClient.ts`.
2. When a component needs data—for example, `DashboardPage.tsx` calls `apiClient.getDashboard()`—`apiClient` uses the browser's `fetch()` function to call `GET http://localhost:5000/api/dashboard`.
3. `apiClient` attaches a header: `Authorization: Bearer <your-jwt-token>`.
4. The backend responds with JSON in one consistent shape:
   - Success: `{ "success": true, "data": ... }`
   - Error: `{ "success": false, "message": "Explanation" }`

---

## 2. Lifecycle of a Single API Request

Trace what happens when you click **Create task** on the Kanban board:

1. **React Component (`KanbanBoard.tsx`)**: Collects title, priority, due date, and assignee, then calls `apiClient.createTask(projectId, payload)`.
2. **Express Router (`backend/src/routes/taskRoutes.ts`)**: Matches `POST /api/projects/:id/tasks` and runs middleware in order:
   - `authenticate`: Checks your Bearer token with Supabase Auth and loads your `profiles` row into `req.user`.
   - `validateRequest`: Uses a **Zod schema** (`createTaskSchema`) to confirm `title` is non-empty and `priority` is `low`, `medium`, or `high`. If invalid, it immediately returns `400 Bad Request`.
   - `requireProjectMember(['owner', 'member'])`: Checks `project_members` to verify you belong to this project and are a student (blocking faculty mentors with `403 Forbidden`).
3. **Controller (`taskController.ts`)**: Extracts validated inputs and calls the service function.
4. **Service (`taskService.ts`)**: Computes the next Kanban `position` and inserts the row into PostgreSQL via `req.supabase`.
5. **PostgreSQL RLS & Triggers**: Double-checks permissions at the database layer before saving the row.
6. **Response**: Returns `201 Created` with the saved task JSON, and React adds it to the column.

---

## 3. How Authentication Works

TeamFlow uses **Supabase Auth** (JSON Web Tokens / JWT):

1. When you submit the Register form (`RegisterPage.tsx`), Supabase creates a record in `auth.users` with your email, hashed password, and metadata (`full_name`, `role`).
2. A PostgreSQL trigger (`on_auth_user_created` in `001_initial_schema.sql`) immediately inserts a matching row into `public.profiles`.
3. When you sign in, Supabase returns a signed **access token** (JWT).
4. On every backend API request, `auth.ts` asks Supabase to verify that token (`supabase.auth.getUser(token)`). Because tokens are cryptographically signed, a user cannot fake someone else's `user_id` or `role`.

---

## 4. How the Database Tables Are Related

- `profiles` is linked 1-to-1 with `auth.users(id)`.
- `projects` belongs to an `owner_id` (`profiles.id`).
- `project_members` is a **join table** connecting `projects` and `profiles` (many-to-many), storing whether each user is an `owner`, `member`, or `mentor`.
- `tasks`, `invitations`, `messages`, and `feedback` all belong to a `project_id` with `ON DELETE CASCADE`, meaning deleting a project cleanly removes its child records.

---

## 5. How the Kanban Board Updates the Database

Drag-and-drop uses `@dnd-kit` in `KanbanBoard.tsx`:

1. When you drop a card into a new column (for example, `To Do` -> `In Progress`), React computes the new `status` and `position` using `computeTaskMove()` in `frontend/src/utils/projectMetrics.ts`.
2. **Optimistic UI**: React updates the screen right away so dragging feels instantaneous.
3. At the same time, React sends `PATCH /api/tasks/:taskId` with `{ status, position }`.
4. **Rollback on error**: If the server rejects the request (for example, if your network drops or you don't have permission), the `catch` block restores the previous task list and shows an error toast.

---

## 6. How to Add a New Feature (Step-by-Step)

Suppose you want to add a **Project Milestone Links** feature:

1. **Database**: Add a table or column in a new SQL migration (`002_milestones.sql`) with RLS policies checking `is_project_member(project_id, auth.uid())`.
2. **Validation**: Add a Zod schema in `backend/src/validators/schemas.ts`.
3. **Backend**: Add service logic in `backend/src/services/`, a controller in `backend/src/controllers/`, and routes in `backend/src/routes/`.
4. **Frontend API**: Add typed methods to `frontend/src/services/apiClient.ts` and types to `frontend/src/types/index.ts`.
5. **UI**: Build a modular React component in `frontend/src/components/` and wire it into `ProjectDetailPage.tsx`.
6. **Tests**: Write pure logic tests in `*.test.ts` and API permission tests in `backend/tests/`.

---

## 7. Debugging Common Errors

- **`400 Bad Request`**: Check the Network tab in browser DevTools to see the exact `message` returned by Zod validation.
- **`401 Unauthorized`**: Your Supabase session may be missing or expired, or `Authorization` header wasn't sent. Check `apiClient.ts`.
- **`403 Forbidden`**: You are logged in, but either you are not a member of that `project_id`, or your role (`faculty` vs `student`, or `member` vs `owner`) is not permitted for that action.
- **`503 Service Unavailable`**: Environment variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) are missing from `backend/.env`.
- **Kanban card snaps back after dragging**: Open browser DevTools -> Network -> look at the `PATCH /api/tasks/:id` response message to see why the backend rejected the update.
