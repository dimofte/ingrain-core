-- Schema-First Database: Indexes
-- Load order: 3 of 6 (controlled by schema_paths in config.toml)
-- This file is AUTHORITATIVE. Migrations are generated artifacts.

-- ============================================
-- TOPICS INDEXES
-- ============================================

CREATE INDEX idx_topics_section_id ON public.topics(section_id);

-- ============================================
-- LESSONS INDEXES
-- ============================================

CREATE INDEX idx_lessons_topic_id ON public.lessons(topic_id);

-- ============================================
-- SCREENS INDEXES
-- ============================================

CREATE INDEX idx_screens_lesson_id ON public.screens(lesson_id);

-- ============================================
-- LESSON_PRACTICE INDEXES
-- ============================================

CREATE INDEX idx_lesson_practice_lesson ON public.lesson_practice(lesson_id);
CREATE INDEX idx_lesson_practice_practice ON public.lesson_practice(practice_id);

-- ============================================
-- USER_PRACTICE INDEXES
-- ============================================

CREATE INDEX idx_user_practice_active ON public.user_practice(user_id) WHERE is_active = TRUE;
CREATE INDEX idx_user_practice_suggestions ON public.user_practice(user_id, pending_ideal DESC) WHERE pending_ideal > 0;

-- ============================================
-- USER_ACTIVITIES INDEXES
-- ============================================

CREATE INDEX idx_user_activities_feed ON public.user_activities(user_id, created_at DESC);

-- ============================================
-- USER_EXERCISE_MISTAKES INDEXES
-- ============================================

-- Composite partial index for cross-lesson review queries
-- Covers: user_id (eq), is_last_correct (partial), created_at (range + order)
CREATE INDEX idx_mistakes_cross_lesson_review
ON public.user_exercise_mistakes(user_id, is_last_correct, created_at)
WHERE is_last_correct = FALSE;
