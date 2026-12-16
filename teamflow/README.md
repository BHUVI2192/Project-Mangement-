# TeamFlow

**Plan Together. Build Together.**

TeamFlow is a full-stack academic group project management and faculty mentorship platform built for college students and instructors. It combines a React + TypeScript frontend, a Node.js + Express REST API backend, and Supabase PostgreSQL + Auth with database-enforced Row-Level Security (RLS).

---

## Features

- **Role-based accounts**: Separate **Student** and **Faculty** registration flows with Supabase Auth and automatic profile creation triggers.
- **Project workspaces**: Students create academic projects with course/subject codes, start dates, deadlines, and overview metrics.
- **Secure invitation system**: Project owners generate separate expiring invitation codes for student teammates (`member`) and faculty mentors (`mentor`), hashed with SHA-256 on the backend and redeemed atomically via PostgreSQL RPC.
- **Drag-and-drop Kanban board**: Three-column board (`To Do`, `In Progress`, `Done`) powered by `@dnd-kit`, supporting assignee & priority filters, overdue task highlighting, optimistic UI updates with automatic rollback on failure, and strict role permissions.
- **Project progress tracking**: Real calculation (`completed / total * 100`, defaulting to `0%` when empty) alongside task counts and project deadlines.
- **Project discussions**: Chronological REST-backed message thread per project with pagination, refresh controls, and sender-only deletion.
- **Faculty mentor feedback**: Dedicated Feedback tab where invited faculty mentors review progress and write, edit, or delete their own guidance notes.
- **Profile & theme settings**: Name and avatar URL updates, initials-based fallback avatars, and light/dark mode preference toggle.

---

## Technology Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Lucide React, `@dnd-kit`
- **Backend**: Node.js, Express.js, TypeScript, Supabase JS SDK, Zod, Helmet, CORS, `express-rate-limit`
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth, Row-Level Security (RLS), PL/pgSQL RPCs

---

## System Architecture

```
Browser (React + Vite SPA)
  |-- Authenticates directly with Supabase Auth (email/password, JWT)
  |-- Calls Express REST API with Authorization: Bearer <access_token>
        |
        v
Express Backend (/api/*)
  |-- Validates JWT via supabase.auth.getUser()
  |-- Validates payloads with Zod schemas
  |-- Enforces project membership and role permissions
  |-- Creates request-scoped Supabase client using the caller's token
        |
        v
Supabase PostgreSQL + RLS
  |-- Enforces row-level policies and triggers per authenticated user
  |-- Runs atomic RPCs for project creation and invitation redemption
```

---

## Prerequisites

- **Node.js** 20+ (v22 recommended) and **npm**
- A free **Supabase** account and project ([supabase.com](https://supabase.com))

---

## 1. Supabase Setup & Database Migration

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** in your Supabase project.
3. Copy the entire contents of `supabase/migrations/001_initial_schema.sql` and execute it.
4. Verify in **Table Editor** that the following 7 tables exist:
   - `profiles`
   - `projects`
   - `project_members`
   - `tasks`
   - `invitations`
   - `messages`
   - `feedback`

### Authentication Configuration in Supabase

1. Go to **Authentication -> Providers -> Email** and ensure Email provider is enabled.
2. Under **Authentication -> URL Configuration**:
   - Set **Site URL** to `http://localhost:5173` (or your deployed frontend URL).
   - Add `http://localhost:5173/reset-password` to **Redirect URLs**.
3. For rapid local classroom testing, you may optionally disable "Confirm email" under Email provider settings so newly registered accounts sign in immediately; otherwise, users confirm via email before logging in.

---

## 2. Environment Variables

Copy the `.env.example` files and fill in your Supabase Project URL and Anon Key (found in **Supabase Dashboard -> Project Settings -> API**).

### Backend (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

### Frontend (`frontend/.env`)

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_API_URL=http://localhost:5000/api
```

> Never place a `SUPABASE_SERVICE_ROLE_KEY` in frontend code or commit `.env` files to Git.

---

## 3. Installation & Running Locally

Open two terminals inside the `teamflow/` directory:

### Terminal 1: Backend

```bash
cd backend
npm install
npm run dev
```

The Express API runs at `http://localhost:5000` (`GET /api/health` verifies readiness).

### Terminal 2: Frontend

```bash
cd frontend
npm install
npm run dev
```

The React app runs at `http://localhost:5173`.

### Production Build Commands

```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
npm run preview
```

---

## 4. Automated Tests

```bash
# Backend unit & API integration tests
cd backend
npm test

# Frontend pure utility tests
cd frontend
npm test
```

---

## Manual Integration Test Checklist (Requires Live Supabase Project)

1. **Auth Flow**: Register a Student account and a Faculty account; verify `profiles` rows are created automatically by the `on_auth_user_created` trigger.
2. **Project Creation**: Sign in as Student -> create a project -> confirm project and `owner` membership are created atomically.
3. **Faculty Guardrail**: Sign in as Faculty -> verify Create Project is unavailable in UI and `POST /api/projects` returns `403`.
4. **Invitations**: Owner generates a Student code and a Faculty mentor code -> verify Student cannot redeem a Mentor code (`403`) and Faculty cannot redeem a Student code (`403`), while matching roles succeed (`200`).
5. **Kanban Drag-and-Drop**: Drag a task between columns -> refresh page -> verify status and column order persist in PostgreSQL.
6. **Mentor Permissions**: Sign in as Faculty mentor -> verify task board is read-only (`PATCH /api/tasks/:id` returns `403`), while Feedback submission succeeds (`201`).
7. **Cross-Project Isolation**: Sign in as an unrelated user -> request another project's `/api/projects/:id` -> verify `403` is returned.

---

## Troubleshooting

- **`401 Authentication required` on API requests**: Ensure `frontend/.env` and `backend/.env` point to the exact same Supabase project URL and anon key.
- **CORS error in browser**: Confirm `FRONTEND_URL` in `backend/.env` matches the origin shown in your browser address bar (e.g., `http://localhost:5173`).
- **`Profile not found` after sign-up**: Verify `001_initial_schema.sql` was executed completely, including the `on_auth_user_created` trigger on `auth.users`.

---

## Deployment

- **Backend**: Deploy `backend/` to Render, Railway, or Fly.io with `npm run build` and `npm start`, setting `FRONTEND_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
- **Frontend**: Deploy `frontend/` to Vercel or Netlify with build command `npm run build`, output directory `dist`, and `VITE_API_URL` pointing to your deployed backend `/api` URL.
