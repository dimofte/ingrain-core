# eql - Database Schema

This document describes the database structure derived from requirements in `data.md` and technical decisions in `../archive/db-tech-decisions.md` (archived; the `TD-DB-00x` tags below refer to sections in that document).
It may contain some differenced from the technical decisions document. This document has higher priority (ie. in case of conflict with TD, use this document).
---

## Tables Overview

| Table | Purpose |
|-------|---------|
| `users` | User accounts and preferences |
| `courses` | Top-level learning content containers |
| `sections` | Groups of topics within a course |
| `topics` | Groups of lessons within a section |
| `lessons` | Individual learning units |
| `screens` | Content screens within lessons |
| `user_lesson_progress` | Tracks lesson completion per user (analytics) |
| `user_course_progress` | Tracks user's current position in a course (active UI) |
| `user_exercise_mistakes` | Records user answers to exercises |
| `user_streaks` | Engagement streak / active-day tracking |
| `practice_options` | Real-world practice content library |
| `lesson_practice` | Links lessons to recommended practice |
| `user_practice` | User's practice selections and practice stats |
| `user_activities` | Activity feed events |

---

## Content Tables

### courses

Learning content organized into courses.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `name` | TEXT | Course title |
| `description` | TEXT | Course description |
| `image_url` | TEXT | Course image or icon |
| `is_published` | BOOLEAN | Whether course is available to users |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

---

### sections

Groups of related topics within a course.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `course_id` | UUID | → courses.id |
| `name` | TEXT | Section title |
| `description` | TEXT | Section description |
| `section_order` | SMALLINT | Order within course |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

**Relationships:**
- Belongs to one `course`
- Has many `topics`

---

### topics

Groups of related lessons within a section.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `section_id` | UUID | → sections.id |
| `name` | TEXT | Topic title |
| `description` | TEXT | Topic description |
| `order` | SMALLINT | Order within section (column is quoted: `"order"`) |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

**Relationships:**
- Belongs to one `section`
- Has many `lessons`

**Indexes:**
- `idx_topics_section_id` on section_id

---

### lessons

Individual learning units containing screens.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `topic_id` | UUID | → topics.id |
| `name` | TEXT | Lesson title |
| `lesson_type` | TEXT | 'theory' or 'practice' (CHECK constraint) |
| `order` | SMALLINT | Order within topic (column is quoted: `"order"`) |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

**Relationships:**
- Belongs to one `topic`
- Has many `screens`
- Links to many `practice_options` via `lesson_practice`

**Indexes:**
- `idx_lessons_topic_id` on topic_id

> **Note:** `description` and `duration_minutes` were removed from `lessons` when the topic hierarchy was introduced. They are not currently stored at the topic level either (`topics` has `description` but no duration column).

---

### screens

Content screens within a lesson (TD-DB-001).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `lesson_id` | UUID | → lessons.id |
| `screen_order` | SMALLINT | Order within lesson |
| `screen_type` | TEXT | One of: 'info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching' |
| `content` | JSONB | Type-specific content (see below) |
| `created_at` | TIMESTAMPTZ | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp |

**Constraints:**
- Unique on (lesson_id, screen_order)

**Relationships:**
- Belongs to one `lesson`
- Has many `user_exercise_mistakes`

**Indexes:**
- `idx_screens_lesson_id` on lesson_id

**Content JSONB structure by screen_type:**

- **info**: `{ title?, body }`
- **multiple_choice_single**: `{ question, options[{id, text, explanation}], correct }`
- **multiple_choice_multi**: `{ question, options[{id, text}], correct[], explanation? }`
- **ordering**: `{ instructions, items[], correct_order[], explanation? }`
- **matching**: `{ instructions, left[], right[], pairs[][], explanation? }`

---

## User Tables

### users

User profile rows. Credentials and sessions live in the Better Auth tables (`auth_user`, `auth_session`, `auth_account`, …); `users.id` equals `auth_user.id`.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key (same as `auth_user.id`) |
| `email` | TEXT | User's email address |
| `display_name` | TEXT | Optional display name |
| `timezone` | TEXT | User's timezone (e.g., 'America/New_York') |
| `onboarding_completed` | BOOLEAN | Whether user finished onboarding |
| `notifications_enabled` | BOOLEAN | Global notification toggle |
| `notification_time` | TIME | Preferred notification time |
| `notification_types` | TEXT[] | Types: 'lesson_reminder', 'practice_reminder' |
| `last_notification_at` | TIMESTAMPTZ | When last notification was sent |
| `created_at` | TIMESTAMPTZ | Account creation (signup) |
| `last_login_at` | TIMESTAMPTZ | Most recent login |
| `auth_provider` | TEXT | OAuth provider ('google', 'apple', 'unknown', etc.); set by `handle_new_user` |

Rows are created automatically by the `handle_new_user` trigger on `auth.users` (see `auth-triggers.sql`), which also initializes a `user_streaks` row.

---

## Progress & Tracking Tables

### user_lesson_progress

Tracks which lessons each user has completed. This table is mostly used for analytics.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | UUID | → users.id |
| `lesson_id` | UUID | → lessons.id |
| `is_completed` | BOOLEAN | Whether lesson is completed |
| `completed_at` | TIMESTAMPTZ | When lesson was completed |
| `time_spent_seconds` | INT | time spent (analytics) |

**Primary Key:** (user_id, lesson_id)

**Relationships:**
- Belongs to one `user`
- Belongs to one `lesson`

**Triggers:**
- `trg_lesson_completed` (runs `on_lesson_completed`): On first completion, creates/updates `user_practice` rows for linked practice **and** logs a `lesson_completed` activity. Active-day tracking is handled by the `complete_lesson` RPC instead (for correct client-timezone handling), so direct inserts here do not count active days.

---

### user_course_progress

Tracks user progress through courses. This is actively used to show the user where they are in the course and to determine which lessons are next.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | UUID | → users.id |
| `course_id` | UUID | → courses.id |
| `completed_at` | TIMESTAMPTZ | If complete, when the course was completed; otherwise null |
| `current_section_id` | UUID | → sections.id; the section containing the next lesson to be completed |
| `current_topic_id` | UUID | → topics.id; the topic containing the next lesson to be completed |
| `current_lesson_id` | UUID | → lessons.id; the next lesson to be completed |

**Primary Key:** (user_id, course_id)

**Relationships:**
- Belongs to one `user`
- Belongs to one `course`

---

### user_exercise_mistakes

Records user wrong answers to exercise screens for adaptive repetition.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | → users.id |
| `screen_id` | UUID | → screens.id |
| `lesson_id` | UUID | → lessons.id (NOT NULL); source lesson where the mistake occurred |
| `is_last_correct` | BOOLEAN | Whether answer was correct the last time it was attempted (default TRUE) |
| `selected_answer` | JSONB | What user selected, when they made the mistake |
| `rep_count` | SMALLINT | Number of times the user has done the exercise (default 1) |
| `created_at` | TIMESTAMPTZ | First failure timestamp (FIFO selection + same-day exclusion) |
| `attempted_at` | TIMESTAMPTZ | Last attempt timestamp (updated on each retry) |

**Constraints:**
- Unique on (user_id, screen_id)

**Relationships:**
- Belongs to one `user`
- Belongs to one `screen`
- Belongs to one `lesson`

**Indexes:**
- `idx_mistakes_cross_lesson_review` on (user_id, is_last_correct, created_at) WHERE is_last_correct = FALSE

**Triggers:**
- `update_mistake_timestamps_trigger`: BEFORE INSERT OR UPDATE OF `selected_answer` — sets `attempted_at = now()` and increments `rep_count` on UPDATE

---

### user_streaks

Engagement streak tracking per user.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | UUID | Primary key, → users.id |
| `current_streak` | INT | Current consecutive-day count |
| `longest_streak` | INT | All-time longest streak |
| `last_activity_date` | DATE | Date of most recent active day (lesson or practice) |
| `milestone_celebrated` | INT | Latest milestone user has seen celebration for |
| `active_days` | INT | Total distinct active days (incremented via `record_user_active_day`) |

**Relationships:**
- Belongs to one `user` (1:1)

---

## Practice Tables

### practice_options

Real-world practice content library (TD-DB-002).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `title` | TEXT | Short practice title |
| `description` | TEXT | 1-2 sentence summary |
| `guidance` | TEXT | Detailed how-to instructions |
| `examples` | TEXT[] | 2-3 example scenarios |
| `tips` | TEXT[] | Practical tips |
| `is_published` | BOOLEAN | Whether available to users |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

**Relationships:**
- Links to many `lessons` via `lesson_practice`
- Has many `user_practice` entries

---

### lesson_practice

Links lessons to recommended practice with ideal practice counts (TD-DB-002).

| Column | Type | Description |
|--------|------|-------------|
| `lesson_id` | UUID | → lessons.id |
| `practice_id` | UUID | → practice_options.id |
| `ideal_rep_count` | SMALLINT | Recommended practice count (default: 3) |

**Primary Key:** (lesson_id, practice_id)

**Relationships:**
- Belongs to one `lesson`
- Belongs to one `practice_options`

**Indexes:**
- `idx_lesson_practice_lesson` on lesson_id
- `idx_lesson_practice_practice` on practice_id

---

### user_practice

User's practice selections and practice statistics (TD-DB-002).

One row per user+practice pair, created via trigger when user completes a lesson that links to the practice.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | UUID | → users.id |
| `practice_id` | UUID | → practice_options.id |
| **Suggestion Tracking** | | |
| `pending_ideal` | INT | Remaining recommended practice (decrements on practice) |
| **Lifetime Stats** | | |
| `total_practice` | INT | Total times practiced (cumulative) |
| `times_selected` | SMALLINT | How many times user selected this practice |
| `times_completed` | SMALLINT | How many times user marked as completed |
| `first_selected_at` | TIMESTAMPTZ | When user first selected (NULL until selection) |
| **Current Session** | | |
| `is_active` | BOOLEAN | Whether currently selected |
| `current_selected_at` | TIMESTAMPTZ | When current session started |
| `session_practice` | INT | practice in current session |
| **Today Tracking** | | |
| `today_practice` | SMALLINT | practice today (resets on date change) |
| `today_date` | DATE | User's local date when last practiced |

**Primary Key:** (user_id, practice_id)

**Relationships:**
- Belongs to one `user`
- Belongs to one `practice_options`

**Indexes:**
- `idx_user_practice_active` on user_id WHERE is_active = TRUE
- `idx_user_practice_suggestions` on (user_id, pending_ideal DESC) WHERE pending_ideal > 0

**Row Creation:**
- Rows are created automatically by `trg_lesson_completed` trigger when user completes a lesson linking to practice
- NOT created when user selects practice (row already exists)

---

## Activity Tables

### user_activities

Activity feed events for tracking notable user actions.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | → users.id |
| `activity_type` | TEXT | 'lesson_completed', 'practice_logged', 'milestone_reached', etc. |
| `reference_id` | UUID | Related entity (lesson_id, practice_id, etc.) |
| `metadata` | JSONB | Additional activity-specific data |
| `created_at` | TIMESTAMPTZ | When activity occurred |

**Relationships:**
- Belongs to one `user`

**Indexes:**
- Index on (user_id, created_at DESC) for activity feed queries

---

## Database Functions

> The database holds **no business-logic functions or triggers** any more. This logic lives in the Fastify server: `server/src/progress/service.ts` (lesson completion, streaks, activity), `server/src/quests/service.ts` (quest actions) and `server/src/auth/hooks.ts` (profile creation on signup). The names below are kept as a description of the behavior each service function reproduces. Schema source: `server/db/schema/`.

### complete_lesson(p_user_id, p_lesson_id, p_local_date)

Called by the app (`POST /v1/me/lessons/:lessonId/complete`) when a user finishes a lesson.

**Actions:**
- Upserts `user_lesson_progress` (marks completed — analytics).
- Resolves the next lesson via `get_next_lesson_id` and upserts `user_course_progress` with the next `current_lesson_id` / `current_topic_id` / `current_section_id` (sets `completed_at` when the course is finished).
- Records the active day via `record_user_active_day` using the client's local date.

### get_next_lesson_id(p_lesson_id)

Returns the next lesson in course order, walking the **Course → Section → Topic → Lesson** hierarchy (next lesson in topic → first lesson of next topic in section → first lesson of first topic in next section). Returns NULL at the end of the course.

### record_user_active_day(p_user_id, p_date)

Increments `user_streaks.active_days` and updates `last_activity_date`, but only if the last active date is before `p_date` (avoids double-counting within a day).

### mark_practice_completed(p_user_id, p_practice_id, p_local_date)

Atomically updates practice counters and logs activity.

**Updates:**
- Increments `total_practice`, `session_practice`
- Decrements `pending_ideal` (minimum 0)
- Resets or increments `today_practice` based on date
- Inserts a `practice_logged` activity and records the active day

### select_practice(p_user_id, p_practice_id)

Deactivates any currently active practice, then activates the selected one (sets `is_active`, `current_selected_at`, `first_selected_at`, increments `times_selected`, resets session/today counters).

### complete_practice_session(p_user_id, p_practice_id)

Marks the active practice session done (`is_active = FALSE`, increments `times_completed`, resets `session_practice`) and logs a `practice_completed` activity.

### Other functions

- `handle_new_user()` — creates the `public.users` profile row (with `auth_provider`) and `user_streaks` row on auth signup. Called by a trigger in `auth-triggers.sql`.
- `update_last_login(p_user_id)` — sets `users.last_login_at = NOW()`.
- `update_updated_at()` — generic `updated_at` trigger helper.
- `update_mistake_timestamps()` — see `user_exercise_mistakes` triggers.
- `on_lesson_completed()` — trigger function behind `trg_lesson_completed`.

---

## Database Triggers

### trg_lesson_completed

Fires on `user_lesson_progress` INSERT or UPDATE (runs `on_lesson_completed`) when a lesson is completed for the first time.

**Actions:**
- For each practice linked to the completed lesson via `lesson_practice`:
  - Creates `user_practice` row if not exists
  - Adds `ideal_rep_count` to `pending_ideal`
- Inserts a `lesson_completed` row into `user_activities`.

> Active-day tracking is **not** done here — it lives in the `complete_lesson` RPC for correct client-timezone handling.

### update_mistake_timestamps_trigger

Fires BEFORE INSERT OR UPDATE OF `selected_answer` on `user_exercise_mistakes`. Sets `attempted_at = now()` and increments `rep_count` on UPDATE. Scoped to `selected_answer` so other updates (e.g. flipping `is_last_correct` on mastery) skip the rep/timestamp logic.

### trg_screens_updated_at

Fires BEFORE UPDATE on `screens` to maintain `updated_at`.

### handle_new_user (auth)

Replaced by the Better Auth user-creation hook (`server/src/auth/hooks.ts`), which creates the `public.users` and `user_streaks` rows.

---

## Entity Relationship Summary

```
courses
  └── sections (1:N)
        └── topics (1:N)
              └── lessons (1:N)
                    ├── screens (1:N)
                    │     └── user_exercise_mistakes (1:N)
                    ├── lesson_practice (N:M) ─── practice_options
                    └── user_lesson_progress (N:M) ─── users

users
  ├── user_lesson_progress (1:N)
  ├── user_course_progress (1:N) ─── courses / sections / topics / lessons (current_* pointers)
  ├── user_exercise_mistakes (1:N)
  ├── user_practice (1:N)
  ├── user_streaks (1:1)
  └── user_activities (1:N)

practice_options
  ├── lesson_practice (1:N)
  └── user_practice (1:N)
```

---

## Notes

- All UUIDs use `gen_random_uuid()` for generation
- All timestamps are `TIMESTAMPTZ` (stored as UTC)
- Dates in user context (e.g., `today_date`) are stored as `DATE` without timezone, representing user's local date
- Foreign keys use `ON DELETE CASCADE` where appropriate
- There is no Row Level Security: every `/v1/me/*` handler filters by the session user

---
