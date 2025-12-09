-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- USERS Table (Profile data)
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
    last_login_at TIMESTAMPTZ
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- COURSES Table
CREATE TABLE public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- SECTIONS Table
CREATE TABLE public.sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    section_order SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;

-- LESSONS Table
CREATE TABLE public.lessons (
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

-- SCREENS Table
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
CREATE INDEX idx_screens_lesson_id ON public.screens(lesson_id);

-- USER LESSON PROGRESS Table
CREATE TABLE public.user_lesson_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    time_spent_seconds INT DEFAULT 0,
    PRIMARY KEY (user_id, lesson_id)
);

ALTER TABLE public.user_lesson_progress ENABLE ROW LEVEL SECURITY;

-- USER COURSE PROGRESS Table
CREATE TABLE public.user_course_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ,
    current_section_id UUID REFERENCES public.sections(id),
    current_lesson_id UUID REFERENCES public.lessons(id),
    PRIMARY KEY (user_id, course_id)
);

ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;

-- USER EXERCISE MISTAKES Table
CREATE TABLE public.user_exercise_mistakes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    screen_id UUID REFERENCES public.screens(id) ON DELETE CASCADE,
    is_last_correct BOOLEAN DEFAULT TRUE,
    selected_answer JSONB,
    attempted_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_exercise_mistakes ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_attempts_user_incorrect ON public.user_exercise_mistakes(user_id, is_last_correct) WHERE is_last_correct = FALSE;

-- USER STREAKS Table
CREATE TABLE public.user_streaks (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    current_streak INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    last_activity_date DATE,
    milestone_celebrated INT
);

ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

-- PRACTICE OPTIONS Table
CREATE TABLE public.practice_options (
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

-- LESSON PRACTICE Table (Junction)
CREATE TABLE public.lesson_practice (
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    practice_id UUID REFERENCES public.practice_options(id) ON DELETE CASCADE,
    ideal_executions SMALLINT DEFAULT 3,
    PRIMARY KEY (lesson_id, practice_id)
);

ALTER TABLE public.lesson_practice ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_lesson_practice_lesson ON public.lesson_practice(lesson_id);
CREATE INDEX idx_lesson_practice_practice ON public.lesson_practice(practice_id);

-- USER PRACTICE Table
CREATE TABLE public.user_practice (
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
CREATE INDEX idx_user_practice_active ON public.user_practice(user_id) WHERE is_active = TRUE;
CREATE INDEX idx_user_practice_suggestions ON public.user_practice(user_id, pending_ideal DESC) WHERE pending_ideal > 0;

-- USER ACTIVITIES Table
CREATE TABLE public.user_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    reference_id UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_activities ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_user_activities_feed ON public.user_activities(user_id, created_at DESC);

-- FUNCTIONS

-- Function to handle new user creation from auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'display_name');
  
  -- Also initialize streaks
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function: mark_practice_completed
CREATE OR REPLACE FUNCTION public.mark_practice_completed(
  p_user_id UUID,
  p_practice_id UUID,
  p_local_date DATE
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.user_practice (user_id, practice_id, total_practice, session_practice, today_practice, today_date, times_completed)
  VALUES (
    p_user_id, 
    p_practice_id, 
    1, -- total
    1, -- session
    1, -- today
    p_local_date,
    1 -- times_completed
  )
  ON CONFLICT (user_id, practice_id) DO UPDATE
  SET 
    total_practice = user_practice.total_practice + 1,
    times_completed = user_practice.times_completed + 1,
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

-- Trigger Function: on_lesson_completed
CREATE OR REPLACE FUNCTION public.on_lesson_completed()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire on FIRST completion (when switching from false to true)
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    -- Create/Update user_practice rows for linked practice
    INSERT INTO public.user_practice (user_id, practice_id, pending_ideal)
    SELECT NEW.user_id, lp.practice_id, lp.ideal_executions
    FROM public.lesson_practice lp
    WHERE lp.lesson_id = NEW.lesson_id
    ON CONFLICT (user_id, practice_id) DO UPDATE
    SET pending_ideal = user_practice.pending_ideal + EXCLUDED.pending_ideal;
    
    -- Log activity
    INSERT INTO public.user_activities (user_id, activity_type, reference_id)
    VALUES (NEW.user_id, 'lesson_completed', NEW.lesson_id);
    
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: trg_lesson_completed
CREATE TRIGGER trg_lesson_completed
  AFTER INSERT OR UPDATE ON public.user_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.on_lesson_completed();

-- OMITTED: updated_at triggers for brevity, can be added if needed

-- RLS POLICIES

-- Users
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Content (Courses, Sections, Lessons, Screens, Practice Options) - Readable by everyone (or just auth users)
-- Assuming public content for now, or auth users
CREATE POLICY "Public content is viewable" ON public.courses FOR SELECT USING (is_published = true);
CREATE POLICY "Public content is viewable" ON public.sections FOR SELECT USING (true); -- Parent course check optional but expensive
CREATE POLICY "Public content is viewable" ON public.lessons FOR SELECT USING (true);
CREATE POLICY "Public content is viewable" ON public.screens FOR SELECT USING (true);
CREATE POLICY "Public content is viewable" ON public.practice_options FOR SELECT USING (is_published = true);
CREATE POLICY "Public content is viewable" ON public.lesson_practice FOR SELECT USING (true);

-- User Progress Tables - Own data only
CREATE POLICY "Users view own lesson progress" ON public.user_lesson_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own lesson progress" ON public.user_lesson_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own lesson progress update" ON public.user_lesson_progress FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users view own course progress" ON public.user_course_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own course progress" ON public.user_course_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own course progress update" ON public.user_course_progress FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users view own mistakes" ON public.user_exercise_mistakes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own mistakes" ON public.user_exercise_mistakes FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users view own streaks" ON public.user_streaks FOR SELECT USING (auth.uid() = user_id);
-- Streaks managed by system/functions mostly, but if client writes:
CREATE POLICY "Users update own streaks" ON public.user_streaks FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users view own practice" ON public.user_practice FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own practice" ON public.user_practice FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users insert own practice" ON public.user_practice FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users view own activities" ON public.user_activities FOR SELECT USING (auth.uid() = user_id);
