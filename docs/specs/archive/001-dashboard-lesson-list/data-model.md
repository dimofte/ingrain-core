# Data Model

**Feature**: Dashboard and Lesson List Screens
**Date**: 2025-12-21

## Overview

This document defines the data entities, relationships, validation rules, and state transitions for the dashboard and lesson list feature.

## Entities

### Course

Represents a learning course with associated lessons.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, NOT NULL | Unique course identifier |
| `title` | TEXT | NOT NULL | Course name (e.g., "Active Listening") |
| `description` | TEXT | NOT NULL | Course description |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update timestamp |

**Relationships**:
- One-to-many with `Lesson` (one course has many lessons)

**Validation Rules**:
- `title` must not be empty
- `title` must be unique across courses

---

### Lesson

Represents an individual lesson within a course.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, NOT NULL | Unique lesson identifier |
| `course_id` | UUID | FOREIGN KEY courses(id), NOT NULL | Parent course |
| `title` | TEXT | NOT NULL | Lesson name |
| `description` | TEXT | NOT NULL | Short teaser-style description for cards |
| `sequence_order` | INTEGER | NOT NULL | Order within course (1, 2, 3, ...) |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update timestamp |

**Relationships**:
- Many-to-one with `Course` (many lessons belong to one course)
- One-to-many with `UserProgress` (one lesson can be completed by many users)

**Validation Rules**:
- `title` must not be empty
- `description` must not be empty (used for card display)
- `sequence_order` must be positive integer
- `sequence_order` must be unique within a course
- Lessons are ordered by `sequence_order ASC` for display

**Business Logic**:
- Lesson status is derived, not stored:
  - **Completed**: User has `user_progress` record for this lesson
  - **Up Next**: First lesson (by sequence_order) without `user_progress` record
  - **Locked**: All lessons after "Up Next"

---

### UserProgress

Tracks which lessons a user has completed.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, NOT NULL | Unique progress record |
| `user_id` | UUID | FOREIGN KEY auth.users(id), NOT NULL | User who completed lesson |
| `lesson_id` | UUID | FOREIGN KEY lessons(id), NOT NULL | Completed lesson |
| `completed_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Completion timestamp |

**Relationships**:
- Many-to-one with `auth.users` (many progress records per user)
- Many-to-one with `Lesson` (many users can complete one lesson)

**Validation Rules**:
- `(user_id, lesson_id)` must be unique (user can only complete a lesson once)
- `completed_at` must be in the past (cannot complete lessons in the future)

**Indexes**:
- `CREATE INDEX idx_user_progress_user_id ON user_progress(user_id)`
- `CREATE INDEX idx_user_progress_lesson_id ON user_progress(lesson_id)`
- `CREATE UNIQUE INDEX idx_user_progress_unique ON user_progress(user_id, lesson_id)`

---

### PracticeItem

Represents a homework practice assigned to a user.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, NOT NULL | Unique practice item |
| `user_id` | UUID | FOREIGN KEY auth.users(id), NOT NULL | User assigned to practice |
| `description` | TEXT | NOT NULL | Practice description (e.g., "Practice reflective listening") |
| `practice_count` | INTEGER | NOT NULL, DEFAULT 0, CHECK (practice_count >= 0) | Number of times practiced this week |
| `is_current` | BOOLEAN | NOT NULL, DEFAULT true | Whether this is the current active practice |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Assignment timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update timestamp |

**Relationships**:
- Many-to-one with `auth.users` (many practice items per user)

**Validation Rules**:
- `description` must not be empty
- `practice_count` must be non-negative
- Only one practice item per user should have `is_current = true` (business logic enforcement)

**Business Logic**:
- Dashboard displays the practice item where `is_current = true`
- If no current practice item exists, dashboard shows "Add Practice" button
- "Done" and "Replace" buttons are visible but non-functional in this feature scope

---

### UserStreak

Tracks consecutive days of user practice activity.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, NOT NULL | Unique streak record |
| `user_id` | UUID | FOREIGN KEY auth.users(id), NOT NULL, UNIQUE | User (one streak per user) |
| `streak_days` | INTEGER | NOT NULL, DEFAULT 0, CHECK (streak_days >= 0) | Current streak count |
| `last_practice_date` | DATE | NOT NULL, DEFAULT CURRENT_DATE | Last day user practiced |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update timestamp |

**Relationships**:
- One-to-one with `auth.users` (each user has exactly one streak record)

**Validation Rules**:
- `streak_days` must be non-negative
- `user_id` must be unique (one streak record per user)
- `last_practice_date` must not be in the future

**Business Logic**:
- If `streak_days = 0`, streak display is hidden on dashboard (per clarifications)
- If `streak_days >= 1`, streak is shown as "{N} days" on dashboard footer
- Streak calculation logic exists elsewhere (out of scope for this feature)

**Indexes**:
- `CREATE UNIQUE INDEX idx_user_streaks_user_id ON user_streaks(user_id)`

---

## Derived Data

### Dashboard Stats

Not a database table, but aggregated data for the dashboard footer.

**Computed Fields**:
| Field | Type | Calculation |
|-------|------|-------------|
| `streakDays` | number | `user_streaks.streak_days` for current user |
| `completionPercentage` | number | `(COUNT(user_progress) / COUNT(lessons)) * 100` for the active course |

**Example Query**:
```sql
WITH course_stats AS (
  SELECT
    COUNT(*) FILTER (WHERE up.id IS NOT NULL) AS completed_count,
    COUNT(*) AS total_count
  FROM lessons l
  LEFT JOIN user_progress up ON l.id = up.lesson_id AND up.user_id = $1
  WHERE l.course_id = $2
)
SELECT
  COALESCE(us.streak_days, 0) AS streak_days,
  ROUND((cs.completed_count::DECIMAL / cs.total_count) * 100) AS completion_percentage
FROM course_stats cs
LEFT JOIN user_streaks us ON us.user_id = $1
```

---

## State Transitions

### Lesson Status State Machine

```
┌─────────┐
│ Locked  │
└────┬────┘
     │ (when all previous lessons completed)
     ▼
┌─────────┐
│ Up Next │
└────┬────┘
     │ (when user completes lesson)
     ▼
┌───────────┐
│ Completed │
└───────────┘
```

**Transitions**:
- **Locked → Up Next**: Triggered when the previous lesson (by `sequence_order`) is completed
- **Up Next → Completed**: Triggered when user completes the lesson (creates `user_progress` record)
- **Completed → (stays)**: No reverse transition (lessons cannot be "un-completed")

**Edge Cases**:
- First lesson in course starts as "Up Next" (no previous lessons to complete)
- When all lessons completed, no lesson has "Up Next" status (all show "Completed")

---

### Practice Item Status

```
┌──────────────┐
│ Not Current  │ (is_current = false)
└──────┬───────┘
       │ (user selects "Replace")
       ▼
┌──────────────┐
│   Current    │ (is_current = true)
└──────┬───────┘
       │ (user clicks "Done")
       ▼
┌──────────────┐
│ Not Current  │ (is_current = false, practice_count incremented)
└──────────────┘
```

**Note**: "Done" and "Replace" button functionality is OUT OF SCOPE for this feature. Buttons are displayed but non-functional.

---

## Data Integrity Rules

### Referential Integrity

- `lessons.course_id` MUST reference valid `courses.id` (CASCADE DELETE)
- `user_progress.user_id` MUST reference valid `auth.users.id` (CASCADE DELETE)
- `user_progress.lesson_id` MUST reference valid `lessons.id` (CASCADE DELETE)
- `practice_items.user_id` MUST reference valid `auth.users.id` (CASCADE DELETE)
- `user_streaks.user_id` MUST reference valid `auth.users.id` (CASCADE DELETE)

### Business Constraints

- Lesson `sequence_order` must be contiguous (no gaps: 1, 2, 3, not 1, 3, 5)
- Only one practice item per user can have `is_current = true`
- Only one user streak record per user
- User progress records are immutable (no UPDATE, only INSERT)

---

## Row Level Security (RLS) Policies

### user_progress

```sql
-- Users can only read their own progress
CREATE POLICY "Users can view own progress"
  ON user_progress FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own progress (future functionality)
CREATE POLICY "Users can insert own progress"
  ON user_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

### practice_items

```sql
-- Users can only read their own practice items
CREATE POLICY "Users can view own practice items"
  ON practice_items FOR SELECT
  USING (auth.uid() = user_id);
```

### user_streaks

```sql
-- Users can only read their own streak
CREATE POLICY "Users can view own streak"
  ON user_streaks FOR SELECT
  USING (auth.uid() = user_id);
```

### courses & lessons

```sql
-- All authenticated users can read all courses and lessons
CREATE POLICY "Authenticated users can view courses"
  ON courses FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view lessons"
  ON lessons FOR SELECT
  USING (auth.role() = 'authenticated');
```

---

## Test Data Requirements

Per FR-019 through FR-024, the following test data must be seeded:

**1 Course**:
- Title: "Active Listening"
- Description: "Master the art of active listening in relationships"

**5+ Lessons**:
- At least 5 lessons with sequential `sequence_order`
- Mix of completed (2-3), up next (1), and locked (2+) states
- Each with title and description

**User Progress**:
- 2-3 completed lessons with completion timestamps
- Timestamps should be varied (e.g., 3 days ago, 2 days ago, 1 day ago)

**Practice Item**:
- 1 current practice item with `is_current = true`
- Practice count: 3 (e.g., "Practiced 3× this week")
- Description: realistic practice description

**Streak Data**:
- Streak days: 7
- Last practice date: current date

**Course Completion**:
- Should calculate to realistic percentage (e.g., 34% if 2 of 6 lessons completed)

---

## Performance Considerations

**Indexing Strategy**:
- Index on `user_progress(user_id)` for fast dashboard stats calculation
- Index on `lessons(course_id, sequence_order)` for fast lesson list ordering
- Unique index on `user_progress(user_id, lesson_id)` prevents duplicates and speeds up lookups

**Query Optimization**:
- Dashboard data fetched in parallel (3 separate queries via `useQueries`)
- Lesson list uses single query with LEFT JOIN on user_progress
- `staleTime: Infinity` for lesson content (immutable, safe to cache)

**Data Volume Assumptions**:
- 1-10 courses per app (MVP: 1 course)
- 10-50 lessons per course (MVP: 5-10 lessons)
- User progress grows linearly with lesson completions (~100 records per user max)
- Practice items: 5-10 per user (only 1 current at a time)

---

## Migration Strategy

**Local Seed Script**: `supabase/seed.sql`

**Tables Already Exist**: Assuming `courses`, `lessons`, `user_progress`, `practice_items`, `user_streaks` tables are already defined in previous migrations (from Epic 2: Lesson Engine). This feature only adds seed data.

**If Tables Don't Exist**: Create them first in a prior migration before running seed data migration.
