-- Schema-First Database: Tables
-- Load order: 2 of 6 (controlled by schema_paths in config.toml)
-- This file is AUTHORITATIVE. Migrations are generated artifacts.
-- Tables are ordered by dependency (parent tables first).

-- ============================================
-- 1. USERS (Profile data - references auth.users)
-- ============================================

CREATE TABLE public.users (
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
    auth_provider TEXT,
    can_report BOOLEAN NOT NULL DEFAULT true,
    qa_mode BOOLEAN NOT NULL DEFAULT false
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 2. COURSES
-- ============================================

CREATE TABLE public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 3. SECTIONS (references courses)
-- ============================================

CREATE TABLE public.sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    section_order SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 3.5. TOPICS (references sections) - NEW for topic hierarchy
-- ============================================

CREATE TABLE public.topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES public.sections(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    "order" SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. LESSONS (references topics)
-- ============================================

CREATE TABLE public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID REFERENCES public.topics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    lesson_type TEXT CHECK (lesson_type IN ('theory', 'practice')),
    "order" SMALLINT NOT NULL,
    label TEXT,  -- content override for the node's short word; NULL = app kind-default
    icon TEXT,   -- content override: a lucide icon name; NULL/unknown = app kind-default
    created_at TIMESTAMPTZ DEFAULT NOW(),
    seed_hash TEXT  -- set by content-seeding; gates no-op re-apply (NULL = never seeded)
);

ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 5. SCREENS (references lessons)
-- ============================================

CREATE TABLE public.screens (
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

-- ============================================
-- 6. QUESTS (catalog — content-authored, unlocked by completing the linked lesson)
-- One lesson unlocks N quests; each quest is tied to exactly one lesson.
-- ============================================

CREATE TABLE public.quests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    guidance TEXT,
    tips TEXT[],
    quest_type TEXT NOT NULL CHECK (quest_type IN ('one_time', 'countable')),
    target_reps SMALLINT NOT NULL DEFAULT 1 CHECK (target_reps BETWEEN 1 AND 18),
    display_order SMALLINT DEFAULT 0,
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 8. USER_STREAKS (references users)
-- ============================================

CREATE TABLE public.user_streaks (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    current_streak INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    last_activity_date DATE,
    milestone_celebrated INT,
    active_days INT NOT NULL DEFAULT 0
);

ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 9. USER_LESSON_PROGRESS (references users, lessons)
-- This table should be mostly used for analytics. Avoid using it for real-time progress tracking, prefer user_course_progress instead!
-- ============================================

CREATE TABLE public.user_lesson_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    time_spent_seconds INT DEFAULT 0,
    PRIMARY KEY (user_id, lesson_id)
);

ALTER TABLE public.user_lesson_progress ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 10. USER_COURSE_PROGRESS (references users, courses, sections, topics, lessons)
-- ============================================

CREATE TABLE public.user_course_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ,
    current_section_id UUID REFERENCES public.sections(id),
    current_topic_id UUID REFERENCES public.topics(id),
    current_lesson_id UUID REFERENCES public.lessons(id),
    PRIMARY KEY (user_id, course_id)
);

ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 11. USER_EXERCISE_MISTAKES (references users, screens, lessons)
-- ============================================

CREATE TABLE public.user_exercise_mistakes (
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

-- ============================================
-- SCREEN_FEEDBACK (user-reported problems on a lesson screen)
-- ============================================

CREATE TABLE public.screen_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    screen_id UUID NOT NULL REFERENCES public.screens(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    course_id UUID NOT NULL,
    screen_order INTEGER NOT NULL,
    category TEXT NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.screen_feedback ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.screen_feedback IS
'User-reported problems on a lesson screen (Duolingo-style flag). category holds a stable id from FEEDBACK_CATEGORIES; comment is optional (required app-side for category=other).';

-- ============================================
-- 12. USER_QUESTS (per-user quest state — one row per user×quest)
-- ============================================

CREATE TABLE public.user_quests (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    quest_id UUID REFERENCES public.quests(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'active', 'archived')),
    progress_reps INT DEFAULT 0,
    times_completed INT DEFAULT 0,
    total_reps INT DEFAULT 0,
    unlocked_at TIMESTAMPTZ,
    first_added_at TIMESTAMPTZ,
    current_added_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, quest_id)
);

ALTER TABLE public.user_quests ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 13. USER_ACTIVITIES (references users)
-- ============================================

CREATE TABLE public.user_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    reference_id UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_activities ENABLE ROW LEVEL SECURITY;
