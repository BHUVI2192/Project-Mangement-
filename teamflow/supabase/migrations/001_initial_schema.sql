-- =============================================================================
-- TeamFlow Initial Database Schema, Functions, Triggers & RLS Policies
-- Target: Supabase PostgreSQL
-- =============================================================================

-- Enable pgcrypto if not already enabled for UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  avatar_url text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2 AND char_length(name) <= 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  subject text NOT NULL CHECK (char_length(trim(subject)) >= 1 AND char_length(subject) <= 120),
  start_date date NOT NULL,
  deadline date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT projects_deadline_after_start CHECK (deadline >= start_date)
);

CREATE TABLE IF NOT EXISTS public.project_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role text NOT NULL CHECK (member_role IN ('owner', 'member', 'mentor')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_members_unique_membership UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 1 AND char_length(title) <= 200),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  position integer NOT NULL DEFAULT 0 CHECK (position >= 0),
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE,
  invited_role text NOT NULL CHECK (invited_role IN ('member', 'mentor')),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) >= 1 AND char_length(content) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) >= 1 AND char_length(content) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON public.projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_project_members_project_id ON public.project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user_id ON public.project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project_status_pos ON public.tasks(project_id, status, position);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON public.tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON public.tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_invitations_project_id ON public.invitations(project_id);
CREATE INDEX IF NOT EXISTS idx_invitations_code_hash ON public.invitations(code_hash);
CREATE INDEX IF NOT EXISTS idx_messages_project_created ON public.messages(project_id, created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_project_created ON public.feedback(project_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 3. UPDATED_AT & SECURITY TRIGGERS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tasks_updated_at ON public.tasks;
CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_feedback_updated_at ON public.feedback;
CREATE TRIGGER trg_feedback_updated_at
  BEFORE UPDATE ON public.feedback
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent account role escalation through profile updates
CREATE OR REPLACE FUNCTION public.prevent_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Account role cannot be modified after registration';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_change();

-- Ensure tasks can only be assigned to student members/owners of the same project
CREATE OR REPLACE FUNCTION public.validate_task_assignee()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_member_role text;
BEGIN
  IF NEW.assigned_to IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT member_role INTO v_member_role
  FROM public.project_members
  WHERE project_id = NEW.project_id
    AND user_id = NEW.assigned_to;

  IF v_member_role IS NULL OR v_member_role NOT IN ('owner', 'member') THEN
    RAISE EXCEPTION 'Tasks can only be assigned to student team members of this project';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_task_assignee ON public.tasks;
CREATE TRIGGER trg_validate_task_assignee
  BEFORE INSERT OR UPDATE OF assigned_to, project_id ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.validate_task_assignee();

-- -----------------------------------------------------------------------------
-- 4. AUTH REGISTRATION PROFILE TRIGGER
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_role text;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'Student'), '@', 1)
  );

  IF char_length(v_full_name) < 2 THEN
    v_full_name := 'TeamFlow User';
  END IF;

  v_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'student');
  IF v_role NOT IN ('student', 'faculty') THEN
    v_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (NEW.id, v_full_name, NULL, v_role)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. NON-RECURSIVE RLS HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_project_member(p_project_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_members
    WHERE project_id = p_project_id
      AND user_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.get_project_member_role(p_project_id uuid, p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT member_role
  FROM public.project_members
  WHERE project_id = p_project_id
    AND user_id = p_user_id
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_project_owner(p_project_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_members
    WHERE project_id = p_project_id
      AND user_id = p_user_id
      AND member_role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_project_with(p_other_user_id uuid, p_current_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_members pm1
    JOIN public.project_members pm2 ON pm1.project_id = pm2.project_id
    WHERE pm1.user_id = p_current_user_id
      AND pm2.user_id = p_other_user_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_project_member(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_project_member_role(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_project_owner(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.shares_project_with(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_project_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_project_member_role(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_project_owner(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_project_with(uuid, uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. ATOMIC TRANSACTIONAL RPC FUNCTIONS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_project_with_owner(
  p_name text,
  p_description text,
  p_subject text,
  p_start_date date,
  p_deadline date
)
RETURNS public.projects
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_user_role text;
  v_project public.projects;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT role INTO v_user_role
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_user_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'ONLY_STUDENTS_CAN_CREATE_PROJECTS';
  END IF;

  INSERT INTO public.projects (owner_id, name, description, subject, start_date, deadline, status)
  VALUES (v_user_id, trim(p_name), COALESCE(p_description, ''), trim(p_subject), p_start_date, p_deadline, 'active')
  RETURNING * INTO v_project;

  INSERT INTO public.project_members (project_id, user_id, member_role)
  VALUES (v_project.id, v_user_id, 'owner');

  RETURN v_project;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_project_with_invitation(p_code_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_user_role text;
  v_invitation public.invitations;
  v_project_status text;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT role INTO v_user_role
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_user_role IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  SELECT * INTO v_invitation
  FROM public.invitations
  WHERE code_hash = p_code_hash
    AND revoked_at IS NULL
    AND expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INVALID_OR_EXPIRED_INVITATION';
  END IF;

  SELECT status INTO v_project_status
  FROM public.projects
  WHERE id = v_invitation.project_id;

  IF v_project_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'PROJECT_ARCHIVED_OR_UNAVAILABLE';
  END IF;

  IF v_invitation.invited_role = 'member' AND v_user_role <> 'student' THEN
    RAISE EXCEPTION 'STUDENT_ACCOUNT_REQUIRED';
  END IF;

  IF v_invitation.invited_role = 'mentor' AND v_user_role <> 'faculty' THEN
    RAISE EXCEPTION 'FACULTY_ACCOUNT_REQUIRED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.project_members
    WHERE project_id = v_invitation.project_id
      AND user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'ALREADY_PROJECT_MEMBER';
  END IF;

  INSERT INTO public.project_members (project_id, user_id, member_role)
  VALUES (v_invitation.project_id, v_user_id, v_invitation.invited_role);

  RETURN jsonb_build_object(
    'project_id', v_invitation.project_id,
    'member_role', v_invitation.invited_role
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_project_with_owner(text, text, text, date, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.join_project_with_invitation(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_project_with_owner(text, text, text, date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_project_with_invitation(text) TO authenticated;

-- -----------------------------------------------------------------------------
-- 7. ROW-LEVEL SECURITY POLICIES
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY profiles_select_self_or_teammate ON public.profiles
  FOR SELECT TO authenticated
  USING (
    auth.uid() = id
    OR public.shares_project_with(id, auth.uid())
  );

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- projects
CREATE POLICY projects_select_member ON public.projects
  FOR SELECT TO authenticated
  USING (public.is_project_member(id, auth.uid()));

CREATE POLICY projects_insert_student_owner ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'student'
    )
  );

CREATE POLICY projects_update_owner ON public.projects
  FOR UPDATE TO authenticated
  USING (public.is_project_owner(id, auth.uid()))
  WITH CHECK (public.is_project_owner(id, auth.uid()));

CREATE POLICY projects_delete_owner ON public.projects
  FOR DELETE TO authenticated
  USING (public.is_project_owner(id, auth.uid()));

-- project_members (non-recursive via SECURITY DEFINER helpers)
CREATE POLICY project_members_select_member ON public.project_members
  FOR SELECT TO authenticated
  USING (public.is_project_member(project_id, auth.uid()));

CREATE POLICY project_members_delete_owner_or_self ON public.project_members
  FOR DELETE TO authenticated
  USING (
    (public.is_project_owner(project_id, auth.uid()) AND user_id <> auth.uid())
    OR (user_id = auth.uid() AND member_role <> 'owner')
  );

-- tasks
CREATE POLICY tasks_select_member ON public.tasks
  FOR SELECT TO authenticated
  USING (public.is_project_member(project_id, auth.uid()));

CREATE POLICY tasks_insert_student_team ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      public.is_project_owner(project_id, auth.uid())
      OR (
        public.get_project_member_role(project_id, auth.uid()) = 'member'
        AND (assigned_to IS NULL OR assigned_to = auth.uid())
      )
    )
  );

CREATE POLICY tasks_update_owner_or_assigned_member ON public.tasks
  FOR UPDATE TO authenticated
  USING (
    public.is_project_owner(project_id, auth.uid())
    OR (
      public.get_project_member_role(project_id, auth.uid()) = 'member'
      AND (assigned_to = auth.uid() OR created_by = auth.uid())
    )
  )
  WITH CHECK (
    public.is_project_owner(project_id, auth.uid())
    OR (
      public.get_project_member_role(project_id, auth.uid()) = 'member'
      AND (assigned_to = auth.uid() OR assigned_to IS NULL)
    )
  );

CREATE POLICY tasks_delete_owner_or_creator_member ON public.tasks
  FOR DELETE TO authenticated
  USING (
    public.is_project_owner(project_id, auth.uid())
    OR (
      public.get_project_member_role(project_id, auth.uid()) = 'member'
      AND created_by = auth.uid()
      AND (assigned_to IS NULL OR assigned_to = auth.uid())
    )
  );

-- invitations
CREATE POLICY invitations_select_owner ON public.invitations
  FOR SELECT TO authenticated
  USING (public.is_project_owner(project_id, auth.uid()));

CREATE POLICY invitations_insert_owner ON public.invitations
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_project_owner(project_id, auth.uid())
    AND created_by = auth.uid()
  );

CREATE POLICY invitations_update_owner ON public.invitations
  FOR UPDATE TO authenticated
  USING (public.is_project_owner(project_id, auth.uid()))
  WITH CHECK (public.is_project_owner(project_id, auth.uid()));

CREATE POLICY invitations_delete_owner ON public.invitations
  FOR DELETE TO authenticated
  USING (public.is_project_owner(project_id, auth.uid()));

-- messages
CREATE POLICY messages_select_member ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_project_member(project_id, auth.uid()));

CREATE POLICY messages_insert_member ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_project_member(project_id, auth.uid())
    AND sender_id = auth.uid()
  );

CREATE POLICY messages_delete_sender ON public.messages
  FOR DELETE TO authenticated
  USING (
    sender_id = auth.uid()
    AND public.is_project_member(project_id, auth.uid())
  );

-- feedback
CREATE POLICY feedback_select_member ON public.feedback
  FOR SELECT TO authenticated
  USING (public.is_project_member(project_id, auth.uid()));

CREATE POLICY feedback_insert_mentor ON public.feedback
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_project_member_role(project_id, auth.uid()) = 'mentor'
    AND faculty_id = auth.uid()
  );

CREATE POLICY feedback_update_author_mentor ON public.feedback
  FOR UPDATE TO authenticated
  USING (
    faculty_id = auth.uid()
    AND public.get_project_member_role(project_id, auth.uid()) = 'mentor'
  )
  WITH CHECK (
    faculty_id = auth.uid()
    AND public.get_project_member_role(project_id, auth.uid()) = 'mentor'
  );

CREATE POLICY feedback_delete_author_mentor ON public.feedback
  FOR DELETE TO authenticated
  USING (
    faculty_id = auth.uid()
    AND public.get_project_member_role(project_id, auth.uid()) = 'mentor'
  );
