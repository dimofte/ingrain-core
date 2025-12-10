# eql - Database Schema

This document describes the database structure derived from requirements in `data.md` and technical decisions in `technical-decisions.md`.
It may contain some differenced from the technical decisions document. This document has higher priority (ie. in case of conflict with TD, use this document).
---

## Tables Overview

| Table | Purpose |
|-------|---------|
| `users` | User accounts and preferences |
| `courses` | Top-level learning content containers |
| `sections` | Groups of lessons within a course |
| `lessons` | Individual learning units |
| `screens` | Content screens within lessons |
| `user_lesson_progress` | Tracks lesson completion per user |
| `user_exercise_mistakes` | Records user answers to exercises |
| `user_streaks` | Engagement streak tracking |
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

Groups of related lessons within a course.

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

---

### lessons

Individual learning units containing screens.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `section_id` | UUID | → sections.id |
| `name` | TEXT | Lesson title |
| `description` | TEXT | Brief lesson description |
| `duration_minutes` | SMALLINT | Estimated completion time |
| `lesson_type` | TEXT | 'theory' or 'practice' |
| `lesson_order` | SMALLINT | Order within section |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

**Relationships:**
- Belongs to one `section`
- Has many `screens`
- Links to many `practice_options` via `lesson_practice`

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

User accounts (managed by Supabase Auth, extended with profile data).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key (from Supabase Auth) |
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
- `trg_lesson_completed`: On first completion, creates/updates `user_practice` rows for linked practice

---

### user_course_progress

Tracks user progress through courses. This is actively used to show the user where they are in the course and to determine which lessons are next.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | UUID | → users.id |
| `course_id` | UUID | → courses.id |
| `completed_at` | TIMESTAMPTZ | If complete, when the course was completed; otherwise null |
| `started_at` | TIMESTAMPTZ | When user started the course |
| `current_section_id` | UUID | → sections.id; the section containing the next lesson to be completed |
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
| `is_last_correct` | BOOLEAN | Whether answer was correct the last time it was attempted |
| `selected_answer` | JSONB | What user selected, when they made the mistake |
| `rep_count` | SMALLINT | Number of times the user has done the exercise |

**Relationships:**
- Belongs to one `user`
- Belongs to one `screen`

**Indexes:**
- `idx_attempts_user_incorrect` on (user_id, is_last_correct) WHERE is_last_correct = FALSE

---

### user_streaks

Engagement streak tracking per user.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | UUID | Primary key, → users.id |
| `current_streak` | INT | Current consecutive-day count |
| `longest_streak` | INT | All-time longest streak |
| `last_activity_date` | DATE | Date of most recent lesson completion |
| `milestone_celebrated` | INT | Latest milestone user has seen celebration for |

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

### mark_practice_completed(user_id, practice_id, local_date)

Atomically updates practice completion counters.

**Parameters:**
- `p_user_id` UUID
- `p_practice_id` UUID
- `p_local_date` DATE (user's local date)

**Updates:**
- Increments `total_practice`, `session_practice`
- Decrements `pending_ideal` (minimum 0)
- Resets or increments `today_practice` based on date

---

## Database Triggers

### trg_lesson_completed

Fires on `user_lesson_progress` INSERT or UPDATE when lesson is completed for the first time.

**Actions:**
- For each practice linked to the completed lesson via `lesson_practice`:
  - Creates `user_practice` row if not exists
  - Adds `ideal_rep_count` to `pending_ideal`

---

## Entity Relationship Summary

```
courses
  └── sections (1:N)
        └── lessons (1:N)
              ├── screens (1:N)
              │     └── user_exercise_mistakes (1:N)
              ├── lesson_practice (N:M) ─── practice_options
              └── user_lesson_progress (N:M) ─── users

users
  ├── user_lesson_progress (1:N)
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
- Supabase Row Level Security (RLS) policies restrict access by `user_id`

---
