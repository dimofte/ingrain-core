-- Schema-First Database: RLS Policies
-- Load order: 5 of 6 (controlled by schema_paths in config.toml)
-- This file is AUTHORITATIVE. Migrations are generated artifacts.

-- ============================================
-- USERS POLICIES
-- ============================================

CREATE POLICY "Users can view own profile"
ON public.users FOR SELECT
USING ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile"
ON public.users FOR UPDATE
USING ((select auth.uid()) = id);

-- ============================================
-- CONTENT POLICIES (Courses, Sections, Lessons, Screens, Practice Options)
-- ============================================

CREATE POLICY "Public content is viewable"
ON public.courses FOR SELECT
USING (is_published = true);

CREATE POLICY "Public content is viewable"
ON public.sections FOR SELECT
USING (true);

CREATE POLICY "Topics are viewable by everyone"
ON public.topics FOR SELECT
USING (true);

CREATE POLICY "Public content is viewable"
ON public.lessons FOR SELECT
USING (true);

CREATE POLICY "Public content is viewable"
ON public.screens FOR SELECT
USING (true);

CREATE POLICY "Public content is viewable"
ON public.practice_options FOR SELECT
USING (is_published = true);

CREATE POLICY "Public content is viewable"
ON public.lesson_practice FOR SELECT
USING (true);

-- ============================================
-- USER_LESSON_PROGRESS POLICIES
-- ============================================

CREATE POLICY "Users view own lesson progress"
ON public.user_lesson_progress FOR SELECT
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users update own lesson progress"
ON public.user_lesson_progress FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own lesson progress update"
ON public.user_lesson_progress FOR UPDATE
USING ((select auth.uid()) = user_id);

-- ============================================
-- USER_COURSE_PROGRESS POLICIES
-- ============================================

CREATE POLICY "Users view own course progress"
ON public.user_course_progress FOR SELECT
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users update own course progress"
ON public.user_course_progress FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own course progress update"
ON public.user_course_progress FOR UPDATE
USING ((select auth.uid()) = user_id);

-- ============================================
-- USER_EXERCISE_MISTAKES POLICIES
-- ============================================

CREATE POLICY "Users view own mistakes"
ON public.user_exercise_mistakes FOR SELECT
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own mistakes"
ON public.user_exercise_mistakes FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own mistakes"
ON public.user_exercise_mistakes FOR UPDATE
USING ((select auth.uid()) = user_id);

-- ============================================
-- USER_STREAKS POLICIES
-- ============================================

CREATE POLICY "Users view own streaks"
ON public.user_streaks FOR SELECT
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own streaks"
ON public.user_streaks FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own streaks"
ON public.user_streaks FOR UPDATE
USING ((select auth.uid()) = user_id);

-- ============================================
-- USER_PRACTICE POLICIES
-- ============================================

CREATE POLICY "Users view own practice"
ON public.user_practice FOR SELECT
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own practice"
ON public.user_practice FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own practice"
ON public.user_practice FOR UPDATE
USING ((select auth.uid()) = user_id);

-- ============================================
-- USER_ACTIVITIES POLICIES
-- ============================================

CREATE POLICY "Users view own activities"
ON public.user_activities FOR SELECT
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own activities"
ON public.user_activities FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);

-- ============================================
-- SCREEN_FEEDBACK POLICIES
-- ============================================
-- Users may submit their own feedback. No select/update/delete for
-- regular users — triage happens out-of-band.

CREATE POLICY "Users insert own screen feedback"
ON public.screen_feedback FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);
