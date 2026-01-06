-- Baseline Migration: Schema-First Database
-- Created: 2026-01-06
-- This baseline consolidates all previous migrations into a single file.
-- Schema files in supabase/schemas/ are now authoritative.
--
-- Previous migrations archived in: supabase/migrations/archive/
-- - 20251209182146_initial_schema.sql
-- - 20251209214557_fix_rls_and_triggers.sql
-- - 20251210142709_feedback_schema_updates.sql
-- - 20251215160000_add_auth_provider_to_users.sql
-- - 20260101000000_add_mistake_repetition_fields.sql
-- - 20260104000000_add_active_days_to_user_streaks.sql
-- - 20260104000001_add_complete_lesson_rpc.sql
-- - 20260105000000_add_update_last_login_rpc.sql

-- ============================================
-- EXTENSIONS (from schemas/extensions.sql)
-- ============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLES (from schemas/tables.sql)
-- ============================================

-- 1. USERS (Profile data - references auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    display_name TEXT,
    timezone TEXT,
    onboarding_completed BOOLEAN DEFAULT FALSE,
    notifications_enabled BOOLEAN DEFAULT TRUE,
    notification_time TIME,
    notification_types TEXT[],
    last_notification_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    auth_provider TEXT
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 2. COURSES
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- 3. SECTIONS (references courses)
CREATE TABLE IF NOT EXISTS public.sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    section_order SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;

-- 4. LESSONS (references sections)
CREATE TABLE IF NOT EXISTS public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES public.sections(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    duration_minutes SMALLINT,
    lesson_type TEXT CHECK (lesson_type IN ('theory', 'practice')),
    lesson_order SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- 5. SCREENS (references lessons)
CREATE TABLE IF NOT EXISTS public.screens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    screen_order SMALLINT NOT NULL,
    screen_type TEXT CHECK (screen_type IN ('info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching')),
    content JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(lesson_id, screen_order)
);

ALTER TABLE public.screens ENABLE ROW LEVEL SECURITY;

-- 6. PRACTICE_OPTIONS
CREATE TABLE IF NOT EXISTS public.practice_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    guidance TEXT,
    examples TEXT[],
    tips TEXT[],
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.practice_options ENABLE ROW LEVEL SECURITY;

-- 7. LESSON_PRACTICE (junction: lessons + practice_options)
CREATE TABLE IF NOT EXISTS public.lesson_practice (
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    practice_id UUID REFERENCES public.practice_options(id) ON DELETE CASCADE,
    ideal_rep_count SMALLINT DEFAULT 3,
    PRIMARY KEY (lesson_id, practice_id)
);

ALTER TABLE public.lesson_practice ENABLE ROW LEVEL SECURITY;

-- 8. USER_STREAKS (references users)
CREATE TABLE IF NOT EXISTS public.user_streaks (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    current_streak INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    last_activity_date DATE,
    milestone_celebrated INT,
    active_days INT NOT NULL DEFAULT 0
);

ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

-- 9. USER_LESSON_PROGRESS (references users, lessons)
CREATE TABLE IF NOT EXISTS public.user_lesson_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    time_spent_seconds INT DEFAULT 0,
    PRIMARY KEY (user_id, lesson_id)
);

ALTER TABLE public.user_lesson_progress ENABLE ROW LEVEL SECURITY;

-- 10. USER_COURSE_PROGRESS (references users, courses, sections, lessons)
CREATE TABLE IF NOT EXISTS public.user_course_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ,
    current_section_id UUID REFERENCES public.sections(id),
    current_lesson_id UUID REFERENCES public.lessons(id),
    PRIMARY KEY (user_id, course_id)
);

ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;

-- 11. USER_EXERCISE_MISTAKES (references users, screens, lessons)
CREATE TABLE IF NOT EXISTS public.user_exercise_mistakes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    screen_id UUID REFERENCES public.screens(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    is_last_correct BOOLEAN DEFAULT TRUE,
    selected_answer JSONB,
    rep_count SMALLINT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT user_exercise_mistakes_user_screen_unique UNIQUE (user_id, screen_id)
);

ALTER TABLE public.user_exercise_mistakes ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.user_exercise_mistakes IS
'Tracks exercise failures for adaptive repetition. Exercises are reviewed in future lessons until is_last_correct = true. Screen content is fetched fresh from screens table during review (not snapshotted).';

COMMENT ON COLUMN public.user_exercise_mistakes.lesson_id IS
'Source lesson where mistake occurred. Used for current-lesson and same-lesson exclusion.';

COMMENT ON COLUMN public.user_exercise_mistakes.created_at IS
'First failure timestamp. Used for FIFO selection (older mistakes reviewed first) and same-day exclusion.';

COMMENT ON COLUMN public.user_exercise_mistakes.attempted_at IS
'Last attempt timestamp. Updated on each retry attempt.';

-- 12. USER_PRACTICE (references users, practice_options)
CREATE TABLE IF NOT EXISTS public.user_practice (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    practice_id UUID REFERENCES public.practice_options(id) ON DELETE CASCADE,
    pending_ideal INT DEFAULT 0,
    total_practice INT DEFAULT 0,
    times_selected SMALLINT DEFAULT 0,
    times_completed SMALLINT DEFAULT 0,
    first_selected_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT FALSE,
    current_selected_at TIMESTAMPTZ,
    session_practice INT DEFAULT 0,
    today_practice SMALLINT DEFAULT 0,
    today_date DATE,
    PRIMARY KEY (user_id, practice_id)
);

ALTER TABLE public.user_practice ENABLE ROW LEVEL SECURITY;

-- 13. USER_ACTIVITIES (references users)
CREATE TABLE IF NOT EXISTS public.user_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    reference_id UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_activities ENABLE ROW LEVEL SECURITY;

-- ============================================
-- INDEXES (from schemas/indexes.sql)
-- ============================================

CREATE INDEX IF NOT EXISTS idx_screens_lesson_id ON public.screens(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_practice_lesson ON public.lesson_practice(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_practice_practice ON public.lesson_practice(practice_id);
CREATE INDEX IF NOT EXISTS idx_user_practice_active ON public.user_practice(user_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_user_practice_suggestions ON public.user_practice(user_id, pending_ideal DESC) WHERE pending_ideal > 0;
CREATE INDEX IF NOT EXISTS idx_user_activities_feed ON public.user_activities(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mistakes_cross_lesson_review ON public.user_exercise_mistakes(user_id, is_last_correct, created_at) WHERE is_last_correct = FALSE;

-- ============================================
-- FUNCTIONS (from schemas/functions.sql)
-- ============================================

-- Reusable updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Helper function to increment active_days
CREATE OR REPLACE FUNCTION public.record_user_active_day(
  p_user_id UUID,
  p_date DATE
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_streaks
  SET
    active_days = CASE
      WHEN last_activity_date IS NULL OR last_activity_date < p_date THEN active_days + 1
      ELSE active_days
    END,
    last_activity_date = p_date
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Function to handle new user creation from auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
BEGIN
  v_provider := COALESCE(
    NULLIF(NEW.raw_app_meta_data->>'provider', ''),
    NULLIF(NEW.raw_app_meta_data->'providers'->>0, ''),
    'unknown'
  );

  INSERT INTO public.users (id, email, display_name, auth_provider, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'display_name',
    v_provider,
    NOW()
  );

  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update last_login_at using server NOW()
CREATE OR REPLACE FUNCTION public.update_last_login(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.users
  SET last_login_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.update_last_login(UUID) TO authenticated;

-- RPC: Complete a lesson with client's local date
CREATE OR REPLACE FUNCTION public.complete_lesson(
  p_user_id UUID,
  p_lesson_id UUID,
  p_local_date DATE
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.user_lesson_progress (user_id, lesson_id, is_completed, completed_at)
  VALUES (p_user_id, p_lesson_id, TRUE, NOW())
  ON CONFLICT (user_id, lesson_id) DO UPDATE
  SET is_completed = TRUE, completed_at = NOW()
  WHERE user_lesson_progress.is_completed = FALSE;

  PERFORM public.record_user_active_day(p_user_id, p_local_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.complete_lesson(UUID, UUID, DATE) TO authenticated;

-- Trigger function: on_lesson_completed
CREATE OR REPLACE FUNCTION public.on_lesson_completed()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    INSERT INTO public.user_practice (user_id, practice_id, pending_ideal)
    SELECT NEW.user_id, lp.practice_id, lp.ideal_rep_count
    FROM public.lesson_practice lp
    WHERE lp.lesson_id = NEW.lesson_id
    ON CONFLICT (user_id, practice_id) DO UPDATE
    SET pending_ideal = user_practice.pending_ideal + EXCLUDED.pending_ideal;

    INSERT INTO public.user_activities (user_id, activity_type, reference_id)
    VALUES (NEW.user_id, 'lesson_completed', NEW.lesson_id);

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: trg_lesson_completed
DROP TRIGGER IF EXISTS trg_lesson_completed ON public.user_lesson_progress;
CREATE TRIGGER trg_lesson_completed
  AFTER INSERT OR UPDATE ON public.user_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.on_lesson_completed();

-- Mark a practice as completed (single execution)
CREATE OR REPLACE FUNCTION public.mark_practice_completed(
  p_user_id UUID,
  p_practice_id UUID,
  p_local_date DATE
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.user_practice (user_id, practice_id, total_practice, session_practice, today_practice, today_date)
  VALUES (
    p_user_id,
    p_practice_id,
    1,
    1,
    1,
    p_local_date
  )
  ON CONFLICT (user_id, practice_id) DO UPDATE
  SET
    total_practice = user_practice.total_practice + 1,
    session_practice = user_practice.session_practice + 1,
    today_practice = CASE
      WHEN user_practice.today_date = EXCLUDED.today_date THEN user_practice.today_practice + 1
      ELSE 1
    END,
    today_date = EXCLUDED.today_date,
    pending_ideal = GREATEST(user_practice.pending_ideal - 1, 0);

  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'practice_logged', p_practice_id);

  PERFORM public.record_user_active_day(p_user_id, p_local_date);
END;
$$ LANGUAGE plpgsql;

-- Complete a practice session
CREATE OR REPLACE FUNCTION public.complete_practice_session(
  p_user_id UUID,
  p_practice_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_practice
  SET
    is_active = FALSE,
    times_completed = COALESCE(times_completed, 0) + 1,
    session_practice = 0
  WHERE user_id = p_user_id AND practice_id = p_practice_id;

  INSERT INTO public.user_activities (user_id, activity_type, reference_id, metadata)
  VALUES (p_user_id, 'practice_completed', p_practice_id, '{"action": "session_complete"}'::jsonb);
END;
$$ LANGUAGE plpgsql;

-- Select (activate) a practice
CREATE OR REPLACE FUNCTION public.select_practice(
  p_user_id UUID,
  p_practice_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_practice
  SET is_active = FALSE
  WHERE user_id = p_user_id AND is_active = TRUE;

  UPDATE public.user_practice
  SET
    is_active = TRUE,
    current_selected_at = NOW(),
    first_selected_at = COALESCE(first_selected_at, NOW()),
    times_selected = COALESCE(times_selected, 0) + 1,
    session_practice = 0,
    today_practice = 0,
    today_date = NULL
  WHERE user_id = p_user_id AND practice_id = p_practice_id;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to auto-update attempted_at and increment rep_count
CREATE OR REPLACE FUNCTION public.update_mistake_timestamps()
RETURNS TRIGGER AS $$
BEGIN
  NEW.attempted_at = now();

  IF TG_OP = 'UPDATE' THEN
    NEW.rep_count = COALESCE(OLD.rep_count, 0) + 1;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for INSERT and UPDATE OF selected_answer only
DROP TRIGGER IF EXISTS update_mistake_timestamps_trigger ON public.user_exercise_mistakes;
CREATE TRIGGER update_mistake_timestamps_trigger
BEFORE INSERT OR UPDATE OF selected_answer ON public.user_exercise_mistakes
FOR EACH ROW
EXECUTE FUNCTION public.update_mistake_timestamps();

-- Trigger for screens updated_at
DROP TRIGGER IF EXISTS trg_screens_updated_at ON public.screens;
CREATE TRIGGER trg_screens_updated_at
  BEFORE UPDATE ON public.screens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- RLS POLICIES (from schemas/rls-policies.sql)
-- ============================================

-- USERS POLICIES
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- CONTENT POLICIES
CREATE POLICY "Public content is viewable" ON public.courses FOR SELECT USING (is_published = true);
CREATE POLICY "Public content is viewable" ON public.sections FOR SELECT USING (true);
CREATE POLICY "Public content is viewable" ON public.lessons FOR SELECT USING (true);
CREATE POLICY "Public content is viewable" ON public.screens FOR SELECT USING (true);
CREATE POLICY "Public content is viewable" ON public.practice_options FOR SELECT USING (is_published = true);
CREATE POLICY "Public content is viewable" ON public.lesson_practice FOR SELECT USING (true);

-- USER_LESSON_PROGRESS POLICIES
CREATE POLICY "Users view own lesson progress" ON public.user_lesson_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own lesson progress" ON public.user_lesson_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own lesson progress update" ON public.user_lesson_progress FOR UPDATE USING (auth.uid() = user_id);

-- USER_COURSE_PROGRESS POLICIES
CREATE POLICY "Users view own course progress" ON public.user_course_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own course progress" ON public.user_course_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own course progress update" ON public.user_course_progress FOR UPDATE USING (auth.uid() = user_id);

-- USER_EXERCISE_MISTAKES POLICIES
CREATE POLICY "Users view own mistakes" ON public.user_exercise_mistakes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own mistakes" ON public.user_exercise_mistakes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own mistakes" ON public.user_exercise_mistakes FOR UPDATE USING (auth.uid() = user_id);

-- USER_STREAKS POLICIES
CREATE POLICY "Users view own streaks" ON public.user_streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own streaks" ON public.user_streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own streaks" ON public.user_streaks FOR UPDATE USING (auth.uid() = user_id);

-- USER_PRACTICE POLICIES
CREATE POLICY "Users view own practice" ON public.user_practice FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own practice" ON public.user_practice FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own practice" ON public.user_practice FOR UPDATE USING (auth.uid() = user_id);

-- USER_ACTIVITIES POLICIES
CREATE POLICY "Users view own activities" ON public.user_activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own activities" ON public.user_activities FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- AUTH TRIGGERS (from schemas/auth-triggers.sql)
-- ============================================
-- MANUAL: CLI cannot diff auth triggers. Any changes here require manual migration.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
