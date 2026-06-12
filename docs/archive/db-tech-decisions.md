# Technical Decisions Log

This document records architectural and schema decisions made during development, including rationale and trade-offs considered.

---

## TD-DB-001: Lesson Screen Storage Architecture

**Date:** 2025-12-08
**Status:** Approved
**Participants:** Winston (Architect), Mary (Analyst), John (PM), Amelia (Dev), Paige (Tech Writer)

### Context

The app needs to store lesson content with multiple screen types (info, multiple choice, ordering, matching). Key requirements from `data.md`:

1. Support 5 screen types with different content structures
2. Track which exercises users got wrong for adaptive repetition
3. Enable analytics on specific exercises
4. Allow content updates without app store releases

### Decision

**Hybrid Normalized Tables + JSONB Content**

Use a normalized `screens` table with stable UUID primary keys, combined with a JSONB `content` column for type-specific flexible data.

### Schema

```sql
-- Screens table with stable identifiers
CREATE TABLE screens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  screen_order SMALLINT NOT NULL,
  screen_type TEXT NOT NULL CHECK (screen_type IN (
    'info',
    'multiple_choice_single',
    'multiple_choice_multi',
    'ordering',
    'matching'
  )),
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  UNIQUE(lesson_id, screen_order)
);

-- Index for fetching screens by lesson
CREATE INDEX idx_screens_lesson_id ON screens(lesson_id);

-- User exercise attempts with proper FK
CREATE TABLE user_exercise_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  screen_id UUID NOT NULL REFERENCES screens(id) ON DELETE CASCADE,
  is_correct BOOLEAN NOT NULL,
  selected_answer JSONB,
  attempted_at TIMESTAMPTZ DEFAULT now()
);

-- Index for adaptive repetition: find user's incorrect attempts
CREATE INDEX idx_attempts_user_incorrect
ON user_exercise_attempts(user_id, is_correct)
WHERE is_correct = FALSE;

-- Index for analytics: attempts per screen
CREATE INDEX idx_attempts_screen ON user_exercise_attempts(screen_id);
```

### Content JSONB Schemas by Type

#### Information Screen
```json
{
  "title": "Optional title",
  "body": "1-3 paragraphs of content"
}
```

#### Single-Answer Multiple Choice
Per-option explanations for learning feedback.
```json
{
  "question": "What is the first step of active listening?",
  "options": [
    { "id": "opt_a", "text": "Interrupting to clarify", "explanation": "Interrupting prevents full understanding" },
    { "id": "opt_b", "text": "Reflecting back what you heard", "explanation": "Reflecting confirms comprehension" },
    { "id": "opt_c", "text": "Offering advice immediately", "explanation": "Premature advice skips understanding" }
  ],
  "correct": "opt_b"
}
```

#### Multiple-Answer Multiple Choice
Single explanation for the correct combination.
```json
{
  "question": "Which are signs of active listening? (Select all)",
  "options": [
    { "id": "opt_a", "text": "Maintaining eye contact" },
    { "id": "opt_b", "text": "Checking your phone" },
    { "id": "opt_c", "text": "Nodding occasionally" },
    { "id": "opt_d", "text": "Interrupting frequently" }
  ],
  "correct": ["opt_a", "opt_c"],
  "explanation": "Eye contact and nodding show engagement without interrupting the speaker."
}
```

#### Ordering Exercise
```json
{
  "instructions": "Arrange these steps in the correct order",
  "items": [
    "Listen without interrupting",
    "Reflect back what you heard",
    "Ask clarifying questions",
    "Respond with your perspective"
  ],
  "correct_order": [0, 1, 2, 3],
  "explanation": "Active listening follows a receive-reflect-clarify-respond pattern."
}
```

#### Matching Exercise
```json
{
  "instructions": "Match each listening barrier with its description",
  "left": ["Filtering", "Daydreaming", "Judging"],
  "right": ["Mind wandering during conversation", "Only hearing what you expect", "Forming opinions before speaker finishes"],
  "pairs": [[0, 1], [1, 0], [2, 2]],
  "explanation": "Recognizing these barriers helps overcome them."
}
```

### TypeScript Types

```typescript
// types/screen.ts

type ScreenType =
  | 'info'
  | 'multiple_choice_single'
  | 'multiple_choice_multi'
  | 'ordering'
  | 'matching';

interface Option {
  id: string;
  text: string;
  explanation?: string;  // Required for single-answer MC
}

interface InfoContent {
  title?: string;
  body: string;
}

interface MultipleChoiceSingleContent {
  question: string;
  options: Required<Option>[];  // explanation required
  correct: string;
}

interface MultipleChoiceMultiContent {
  question: string;
  options: Omit<Option, 'explanation'>[];
  correct: string[];
  explanation?: string;
}

interface OrderingContent {
  instructions: string;
  items: string[];
  correct_order: number[];
  explanation?: string;
}

interface MatchingContent {
  instructions: string;
  left: string[];
  right: string[];
  pairs: [number, number][];
  explanation?: string;
}

type ScreenContent =
  | { type: 'info' } & InfoContent
  | { type: 'multiple_choice_single' } & MultipleChoiceSingleContent
  | { type: 'multiple_choice_multi' } & MultipleChoiceMultiContent
  | { type: 'ordering' } & OrderingContent
  | { type: 'matching' } & MatchingContent;

interface Screen {
  id: string;
  lesson_id: string;
  screen_order: number;
  screen_type: ScreenType;
  content: ScreenContent;
  created_at: string;
  updated_at: string;
}
```

### Query Patterns

#### Fetch screens for a lesson (client-side)
```typescript
const { data: screens } = useQuery({
  queryKey: queryKeys.screens.byLesson(lessonId),
  queryFn: () => supabase
    .from('screens')
    .select('*')
    .eq('lesson_id', lessonId)
    .order('screen_order'),
});
```

#### Edge Function bundling (recommended for production)
```sql
-- In get-section-bundle Edge Function
SELECT
  l.*,
  (
    SELECT json_agg(s ORDER BY s.screen_order)
    FROM screens s
    WHERE s.lesson_id = l.id
  ) as screens
FROM lessons l
WHERE l.section_id = $1
ORDER BY l.lesson_order;
```

#### Find exercises user got wrong (for adaptive repetition)
```sql
SELECT DISTINCT s.*
FROM user_exercise_attempts a
JOIN screens s ON s.id = a.screen_id
WHERE a.user_id = $1
  AND a.is_correct = FALSE
  AND s.screen_type != 'info';
```

### Alternatives Considered

#### Alternative A: Fully Embedded JSONB
```sql
lessons (
  id UUID,
  screens JSONB  -- Array of all screen objects
)
```

**Rejected because:**
- No referential integrity for user attempts
- Screen reordering breaks index-based references
- Complex JSONB path queries for analytics

#### Alternative B: Fully Normalized (Separate Tables per Type)
```sql
info_screens (...)
multiple_choice_screens (...)
ordering_screens (...)
```

**Rejected because:**
- Excessive complexity for 5 types
- JOINs become unwieldy
- Adding new types requires DDL changes

### Rationale

1. **Adaptive Learning Requirement**: FK from `user_exercise_attempts.screen_id` to `screens.id` ensures reliable tracking of which exercises users failed
2. **Referential Integrity**: Database enforces that attempts reference valid screens
3. **Flexibility Preserved**: JSONB content allows content tweaks without migrations
4. **Query Performance**: Standard B-tree indexes outperform GIN indexes for our access patterns
5. **Edge Function Bundling**: Denormalize at read time for optimal client caching

### Trade-offs Accepted

- Content authoring requires multi-table inserts (mitigated by Edge Functions or transactions)
- Adding a 6th screen type requires schema migration (acceptable given low likelihood)
- No FK constraint on option IDs within JSONB (validated at application layer)

### Implementation Notes

- Amelia: Update `queryKeys.ts` to include `screens.byLesson(lessonId)`
- Edge Function `get-section-bundle` needs modification to JOIN screens
- TypeScript discriminated union enables type-safe content handling in lesson engine

---

## TD-DB-002: Homework / Real-World Practice Data Architecture

**Date:** 2025-12-08
**Status:** Approved (Revised)
**Participants:** Winston (Architect), Mary (Analyst), John (PM), Amelia (Dev), Paige (Tech Writer)

### Context

The app includes a "homework" feature where users select real-world practices to work on outside the app. Key requirements from `data.md`:

1. Homework options have titles, descriptions, guidance, examples, and tips
2. Users can have multiple active homework (typically 2 concurrent)
3. Track practice counts: today, since selection, and lifetime total
4. Maintain cumulative history per user+homework pair
5. Lessons link directly to homework with "ideal execution" counts for suggestions

### Revision Notes

Original approach used a `homework_practice_log` table with individual rows per practice event. This was revised due to:
- **Scalability concerns**: Log table grows unbounded (users × homework × days × practices)
- **Performance**: Counting today's practices required scanning/aggregating log rows
- **Simplicity**: Skills abstraction was unnecessary; direct lesson→homework linking is clearer

### Decision

**Direct Lesson-Homework Linking + Denormalized Counters**

Replace skills with explicit `lesson_homework` join table. Replace practice log with embedded counters on `user_homework` for O(1) reads.

### Schema

```sql
-- Homework options (content library)
-- NOTE: No skills column - linking is via lesson_homework table
CREATE TABLE homework_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,           -- 1-2 sentence summary
  guidance TEXT NOT NULL,              -- Detailed how-to instructions
  examples TEXT[] NOT NULL,            -- 2-3 example scenarios
  tips TEXT[] NOT NULL,                -- Practical tips
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Lesson-to-homework linking (replaces skills matching)
-- Each lesson recommends specific homework with ideal practice counts
CREATE TABLE lesson_homework (
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  homework_id UUID NOT NULL REFERENCES homework_options(id) ON DELETE CASCADE,
  ideal_rep_count SMALLINT NOT NULL DEFAULT 3 CHECK (ideal_rep_count > 0),
  PRIMARY KEY (lesson_id, homework_id)
);

-- Index for "what homework does this lesson suggest"
CREATE INDEX idx_lesson_homework_lesson ON lesson_homework(lesson_id);

-- Index for "which lessons suggest this homework"
CREATE INDEX idx_lesson_homework_homework ON lesson_homework(homework_id);

-- User homework: ONE ROW per user+homework pair, forever
-- Uses denormalized counters for O(1) reads
-- Rows are CREATED when first lesson linking to this homework is completed
CREATE TABLE user_homework (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  homework_id UUID NOT NULL REFERENCES homework_options(id) ON DELETE CASCADE,

  -- Suggestion tracking (for O(1) suggestion queries)
  pending_ideal INT NOT NULL DEFAULT 0,  -- Decrements on practice, increments on lesson completion

  -- Lifetime stats (cumulative, never reset)
  total_practices INT NOT NULL DEFAULT 0,
  times_selected SMALLINT NOT NULL DEFAULT 0,
  times_completed SMALLINT NOT NULL DEFAULT 0,
  first_selected_at TIMESTAMPTZ,  -- NULL until first selection

  -- Current session (reset on each new selection)
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  current_selected_at TIMESTAMPTZ,
  session_practices INT NOT NULL DEFAULT 0,

  -- Today tracking (user's local date)
  today_practices SMALLINT NOT NULL DEFAULT 0,
  today_date DATE,  -- User's local date when last practiced

  PRIMARY KEY (user_id, homework_id)
);

-- Index for finding active homework fast
CREATE INDEX idx_user_homework_active
ON user_homework(user_id)
WHERE is_active = TRUE;

-- Index for homework suggestions (pending practices)
CREATE INDEX idx_user_homework_suggestions
ON user_homework(user_id, pending_ideal DESC)
WHERE pending_ideal > 0;
```

### Row Creation via Trigger (On Lesson Completion)

Rows in `user_homework` are NOT created when user selects homework. They are created automatically when the user completes a lesson that links to homework (via `lesson_homework`). This ensures suggestions are available immediately.

```sql
-- Trigger: Create/update user_homework when lesson is completed for first time
CREATE OR REPLACE FUNCTION on_lesson_completed()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire on FIRST completion (insert with completed=true, or update false→true)
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    -- Upsert user_homework for each linked homework
    INSERT INTO user_homework (user_id, homework_id, pending_ideal)
    SELECT NEW.user_id, lh.homework_id, lh.ideal_rep_count
    FROM lesson_homework lh
    WHERE lh.lesson_id = NEW.lesson_id
    ON CONFLICT (user_id, homework_id) DO UPDATE
    SET pending_ideal = user_homework.pending_ideal + EXCLUDED.pending_ideal;

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_lesson_completed
AFTER INSERT OR UPDATE ON user_lesson_progress
FOR EACH ROW EXECUTE FUNCTION on_lesson_completed();
```

**Key behavior:**
- First lesson completion creates `user_homework` row with `pending_ideal = ideal_rep_count`
- Subsequent lesson completions (for same homework) add to `pending_ideal`
- Trigger only fires once per lesson (on first completion)

### How Today Tracking Works

The `today_practices` counter resets automatically when the user's local date changes:

```sql
-- When marking as practiced, client sends their local date
UPDATE user_homework SET
  total_practices = total_practices + 1,
  session_practices = session_practices + 1,
  today_practices = CASE
    WHEN today_date = $user_local_date THEN today_practices + 1
    ELSE 1  -- Reset counter if new day
  END,
  today_date = $user_local_date
WHERE user_id = $1 AND homework_id = $2;
```

**Timezone handling**: Client sends their local date (e.g., `2025-12-08`). The database stores this as a `DATE` without timezone. "Today" is whatever the user's device considers today.

### TypeScript Types

```typescript
// types/homework.ts

interface HomeworkOption {
  id: string;
  title: string;
  description: string;
  guidance: string;
  examples: string[];
  tips: string[];
  is_published: boolean;
  created_at: string;
}

interface LessonHomework {
  lesson_id: string;
  homework_id: string;
  ideal_rep_count: number;
}

interface UserHomework {
  user_id: string;
  homework_id: string;

  // Suggestion tracking
  pending_ideal: number;  // Pre-computed, decrements on practice

  // Lifetime stats
  total_practices: number;
  times_selected: number;
  times_completed: number;
  first_selected_at: string | null;  // NULL until first selection

  // Current session
  is_active: boolean;
  current_selected_at: string | null;
  session_practices: number;

  // Today tracking
  today_practices: number;
  today_date: string | null;  // 'YYYY-MM-DD' format
}

// View type for active homework display
interface ActiveHomeworkView {
  homework: HomeworkOption;
  is_active: true;
  current_selected_at: string;
  session_practices: number;
  today_practices: number;
  total_practices: number;
}

// View type for homework suggestions
interface HomeworkSuggestion {
  homework: HomeworkOption;
  pending_ideal: number;    // Pre-computed remaining practices
  total_practices: number;
  is_active: boolean;
}
```

### Query Patterns

#### Get user's active homework (fast, no aggregation)
```sql
SELECT
  h.*,
  uh.is_active,
  uh.current_selected_at,
  uh.session_practices,
  uh.today_practices,
  uh.today_date,
  uh.total_practices
FROM user_homework uh
JOIN homework_options h ON h.id = uh.homework_id
WHERE uh.user_id = $1 AND uh.is_active = TRUE;
```

#### Mark homework as practiced (atomic update)
```sql
-- RPC function for atomic practice marking
CREATE OR REPLACE FUNCTION mark_homework_practiced(
  p_user_id UUID,
  p_homework_id UUID,
  p_local_date DATE
) RETURNS user_homework AS $$
UPDATE user_homework SET
  total_practices = total_practices + 1,
  session_practices = session_practices + 1,
  pending_ideal = GREATEST(0, pending_ideal - 1),  -- Decrement but never go negative
  today_practices = CASE
    WHEN today_date = p_local_date THEN today_practices + 1
    ELSE 1
  END,
  today_date = p_local_date
WHERE user_id = p_user_id AND homework_id = p_homework_id
RETURNING *;
$$ LANGUAGE SQL;
```

#### Select homework (update only - row already exists from lesson completion)
```sql
UPDATE user_homework SET
  is_active = TRUE,
  current_selected_at = now(),
  first_selected_at = COALESCE(first_selected_at, now()),  -- Set only on first selection
  times_selected = times_selected + 1,
  session_practices = 0,
  today_practices = 0,
  today_date = NULL
WHERE user_id = $1 AND homework_id = $2;
```

#### Deselect homework (without completing)
```sql
UPDATE user_homework
SET is_active = FALSE
WHERE user_id = $1 AND homework_id = $2;
```

#### Complete homework
```sql
UPDATE user_homework
SET is_active = FALSE, times_completed = times_completed + 1
WHERE user_id = $1 AND homework_id = $2;
```

#### Get homework suggestions (O(1) - no joins or aggregation!)
```sql
-- Simple query using pre-computed pending_ideal
SELECT
  h.*,
  uh.pending_ideal,
  uh.total_practices,
  uh.is_active
FROM user_homework uh
JOIN homework_options h ON h.id = uh.homework_id
WHERE uh.user_id = $1
  AND uh.pending_ideal > 0
  AND h.is_published = TRUE
ORDER BY uh.pending_ideal DESC;
```

*Returns homework sorted by pending practices. No aggregation needed - `pending_ideal` is pre-computed via trigger.*

#### Prioritize/Deprioritize homework
```sql
-- Increase priority (user wants to practice more)
UPDATE user_homework
SET pending_ideal = pending_ideal + $amount
WHERE user_id = $1 AND homework_id = $2;

-- Decrease priority (user wants to practice less)
UPDATE user_homework
SET pending_ideal = GREATEST(0, pending_ideal - $amount)
WHERE user_id = $1 AND homework_id = $2;
```

#### Get homework history (all user's homework stats)
```sql
SELECT
  h.*,
  uh.total_practices,
  uh.times_selected,
  uh.times_completed,
  uh.first_selected_at,
  uh.is_active
FROM user_homework uh
JOIN homework_options h ON h.id = uh.homework_id
WHERE uh.user_id = $1
ORDER BY uh.first_selected_at DESC;
```

### Client Implementation

```typescript
// hooks/useHomework.ts

export function useActiveHomework(userId: string) {
  return useQuery({
    queryKey: queryKeys.homework.active(userId),
    queryFn: async () => {
      const { data } = await supabase
        .from('user_homework')
        .select(`
          *,
          homework:homework_options(*)
        `)
        .eq('user_id', userId)
        .eq('is_active', true);
      return data;
    },
  });
}

export function useMarkPracticed() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ homeworkId }: { homeworkId: string }) => {
      const localDate = format(new Date(), 'yyyy-MM-dd');

      const { data } = await supabase.rpc('mark_homework_practiced', {
        p_user_id: getCurrentUserId(),
        p_homework_id: homeworkId,
        p_local_date: localDate,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.homework.active });
    },
  });
}

export function useHomeworkSuggestions(userId: string) {
  return useQuery({
    queryKey: queryKeys.homework.suggestions(userId),
    queryFn: async () => {
      const { data } = await supabase
        .from('user_homework')
        .select(`
          pending_ideal,
          total_practices,
          is_active,
          homework:homework_options!inner(*)
        `)
        .eq('user_id', userId)
        .gt('pending_ideal', 0)
        .eq('homework.is_published', true)
        .order('pending_ideal', { ascending: false });
      return data;
    },
  });
}
```

### Suggestion Logic Explained

The `pending_ideal` counter is pre-computed via database trigger:

1. **On lesson completion**: Trigger fires, adds `ideal_rep_count` to `pending_ideal` for each linked homework
2. **On practice**: `pending_ideal` decrements by 1 (minimum 0)
3. **Suggestions query**: Simply filters `pending_ideal > 0` and sorts descending

**Example flow:**
- User completes Lesson 1 → Trigger adds "Active Listening" row with `pending_ideal = 3`
- User completes Lesson 5 → Trigger updates: `pending_ideal = 3 + 5 = 8`
- User practices 3 times → `pending_ideal = 5`
- Suggestion shows "Active Listening" with 5 remaining
- User practices 5 more times → `pending_ideal = 0` → removed from suggestions

**Prioritize/Deprioritize feature:**
- User can manually adjust `pending_ideal` to increase/decrease homework priority
- Simple UPDATE query, no complex recalculation needed

### Alternatives Considered

#### Alternative A: Practice Log Table (Original TD-DB-002)
```sql
homework_practice_log (
  id UUID,
  user_homework_id UUID,
  practiced_at TIMESTAMPTZ
)
```

**Rejected because:**
- Unbounded growth (users × homework × days × practices/day)
- Required aggregation for every read
- "Today count" required timezone-aware filtering on every query

#### Alternative B: Skills-Based Matching (Original TD-DB-002)
```sql
lessons (skills skill_tag[])
homework_options (skills skill_tag[])
-- Match via array overlap
```

**Rejected because:**
- Extra abstraction layer without clear benefit
- Doesn't support "ideal executions per lesson"
- Direct linking is simpler and more explicit

#### Alternative C: Separate Rows Per Selection
```sql
user_homework (
  id UUID PRIMARY KEY,  -- Multiple rows per user+homework
  user_id UUID,
  homework_id UUID,
  selected_at TIMESTAMPTZ,
  ...
)
```

**Rejected because:**
- Complicates lifetime stats aggregation
- User re-selecting same homework creates new row vs. reactivating
- Single row with counters is simpler

### Rationale

1. **Direct Lesson→Homework Links**: Explicit, no abstraction overhead, supports ideal_rep_count
2. **Denormalized Counters**: O(1) reads for today/session/total/pending counts
3. **Single Row Per User+Homework**: Lifetime stats preserved across selections
4. **Client-Provided Local Date**: Simplest timezone handling, no server-side complexity
5. **Trigger-Based Row Creation**: Rows exist before user selects, enabling immediate suggestions
6. **Pre-computed `pending_ideal`**: Suggestions query is O(1), no JOINs or aggregation needed
7. **Prioritize/Deprioritize**: Simple counter manipulation enables user control over suggestions

### Trade-offs Accepted

- **No practice history log**: Cannot answer "when exactly did user practice?" — acceptable, not a requirement
- **Client sends local date**: Trusts client clock — acceptable for practice tracking
- **Timezone edge cases**: User changing timezones mid-day may see unexpected "today" count — rare edge case accepted

### Implementation Notes

- `queryKeys.ts` needs: `homework.active(userId)`, `homework.suggestions(userId)`, `homework.history(userId)`
- Create RPC function: `mark_homework_practiced`
- Create trigger: `on_lesson_completed` on `user_lesson_progress` table
- Client uses `date-fns` `format(new Date(), 'yyyy-MM-dd')` for local date
- Consider optimistic updates for `markPracticed` mutation
- Suggestions query no longer needs RPC — use direct Supabase client query

---

## TD-DB-003: Localization Strategy for DB-Backed Content

**Date:** 2025-12-12
**Status:** Approved
**Participants:** Winston (Architect), Mary (Analyst), John (PM), Amelia (Dev)

### Context

The product will need multi-language support (i18n/l10n) in the future. For the next ~year, the app will run in English only, but we want to minimize future development effort by:

- Avoiding premature schema changes in the MVP
- Keeping a clean boundary between UI copy (app-owned) and content (DB-owned)
- Ensuring the app can later request localized content without widespread refactors

We also expect future user-generated content (e.g., notes), which should remain stored and displayed “as written” (no automatic translation of user content).

### Decision

**MVP (English-only): Keep current schema as canonical English**

- Treat all existing DB-backed text fields as canonical `en` content.
- Do not add translation tables or locale columns in Epic 1 / MVP.
- Add frontend i18n plumbing for UI copy (labels, buttons, errors) immediately, but continue to read DB content as English.

**Future (multi-language): Add translation tables + localized read surface with fallback**

When additional languages are introduced:

- Add per-entity translation tables (e.g., `{entity}_translations`) keyed by `(entity_id, locale)` and containing translated fields.
- Provide a stable localized read surface (Postgres views and/or RPC functions) that resolves translated fields for a requested `locale` with fallback to base English content.
- Keep base tables as the canonical English source; do not overwrite base text with translations.

**User-generated content (future): store as written**

- User-generated text (e.g., notes) remains stored and displayed as-authored.
- When notes are introduced, store an explicit `language_code` (or equivalent) on the note at creation time for display/UX purposes, without translating/mutating the original content.

### Rationale

1. **Zero schema churn in MVP**: avoids migrations, backfills, and query complexity while we are English-only.
2. **Minimize future app refactors**: a localized read surface keeps UI code stable when DB translations are introduced.
3. **Clear ownership boundary**: UI copy stays in the app i18n system; product content stays DB-owned and becomes localized later.
4. **Preserve user intent**: user-generated notes should not be translated automatically, preventing semantic drift and trust issues.

### Trade-offs Accepted

- **Short-term limitation**: DB content cannot be localized until translation tables/read surface are added.
- **Later work required**: adding localized views/RPC and translation tables is a non-trivial project, but it is intentionally deferred until needed.

### Implementation Notes

- When introducing translations, standardize locale strings (e.g., `en`, `es`, `pt-BR`) and enforce uniqueness: `UNIQUE(entity_id, locale)`.
- Prefer a consistent fallback rule: `requested locale → base en`.
- For JSONB content (e.g., `screens.content`), translations should mirror the JSON shape and only replace human-readable strings; consider storing the translated JSONB payload in the translation table.

---
