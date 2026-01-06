-- Migration: Fix RLS policies, triggers, and functions
-- Fixes issues identified in Story 1-4 review

-- ============================================
-- 1. Add missing RLS INSERT policies
-- ============================================

-- user_activities: Add INSERT policy
CREATE POLICY "Users insert own activities"
ON public.user_activities FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- user_streaks: Add INSERT policy
CREATE POLICY "Users insert own streaks"
ON public.user_streaks FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 2. Add updated_at trigger for screens table
-- ============================================

-- Create reusable updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for screens table
CREATE TRIGGER trg_screens_updated_at
  BEFORE UPDATE ON public.screens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- 3. Fix mark_practice_completed function
-- ============================================
-- Issue: Original function incorrectly increments times_completed on every practice.
-- Fix: Remove times_completed increment - it should only be incremented when
-- user explicitly "completes" their practice session (separate action).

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
    1, -- total
    1, -- session
    1, -- today
    p_local_date
  )
  ON CONFLICT (user_id, practice_id) DO UPDATE
  SET
    total_practice = user_practice.total_practice + 1,
    session_practice = user_practice.session_practice + 1,
    -- Reset today_practice if date changed, else increment
    today_practice = CASE
      WHEN user_practice.today_date = EXCLUDED.today_date THEN user_practice.today_practice + 1
      ELSE 1
    END,
    today_date = EXCLUDED.today_date,
    -- Decrement pending_ideal, floor at 0
    pending_ideal = GREATEST(user_practice.pending_ideal - 1, 0);

  -- Log activity
  INSERT INTO public.user_activities (user_id, activity_type, reference_id)
  VALUES (p_user_id, 'practice_logged', p_practice_id);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 4. Create complete_practice_session function
-- ============================================
-- This function should be called when user explicitly "completes" their practice session
-- It increments times_completed and resets session counters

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

  -- Log activity
  INSERT INTO public.user_activities (user_id, activity_type, reference_id, metadata)
  VALUES (p_user_id, 'practice_completed', p_practice_id, '{"action": "session_complete"}'::jsonb);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 5. Create select_practice function
-- ============================================
-- Helper function for selecting a practice (activating it)

CREATE OR REPLACE FUNCTION public.select_practice(
  p_user_id UUID,
  p_practice_id UUID
)
RETURNS VOID AS $$
BEGIN
  -- First deactivate any currently active practice for this user
  UPDATE public.user_practice
  SET is_active = FALSE
  WHERE user_id = p_user_id AND is_active = TRUE;

  -- Activate the selected practice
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
