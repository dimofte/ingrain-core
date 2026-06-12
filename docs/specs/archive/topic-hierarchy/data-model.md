# Data Model: Course Topic Hierarchy

**Date**: 2026-01-12
**Spec**: [spec.md](./spec.md)

## Summary of Schema Changes

1. **NEW**: `topics` table with columns: `id`, `section_id`, `name`, `description`, `order`, `created_at`
2. **MODIFIED**: `lessons` table
   - FK changed: `section_id` → `topic_id`
   - Columns removed: `description`, `duration_minutes`
   - Column renamed: `lesson_order` → `order`
3. **MODIFIED**: `user_course_progress` table - added `current_topic_id` column

**Rationale**: Description and duration belong at the topic level (shown on topic cards), not individual lessons. Consistent `order` naming across all tables.

## Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   courses   │──1:N──│  sections   │──1:N──│   topics    │──1:N──│   lessons   │
│             │       │             │       │   (NEW)     │       │             │
│ id (PK)     │       │ id (PK)     │       │ id (PK)     │       │ id (PK)     │
│ name        │       │ course_id   │       │ section_id  │       │ topic_id    │ ← changed
│ description │       │ name        │       │ name        │       │ name        │
│ image_url   │       │ description │       │ description │       │ lesson_type │
│ is_published│       │ order       │       │ order       │       │ order       │
│ created_at  │       │ created_at  │       │ created_at  │       │ created_at  │
└─────────────┘       └─────────────┘       └─────────────┘       └─────────────┘
                                                                   ↑ REMOVED: description,
                                                                     duration_minutes

┌───────────────────────┐
│  user_course_progress │
│                       │
│ user_id (PK, FK)      │
│ course_id (PK, FK)    │
│ current_section_id    │
│ current_topic_id      │ ← NEW
│ current_lesson_id     │
│ completed_at          │
└───────────────────────┘
```

## New Table: topics

**Purpose**: Intermediate grouping level between sections and lessons. Represents a learning unit (displayed as expandable cards in the lesson list).

### Schema Definition

```sql
-- Add to supabase/schemas/tables.sql after sections table

-- ============================================
-- 3.5. TOPICS (references sections) - NEW
-- ============================================

CREATE TABLE public.topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES public.sections(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    order SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
```

### Fields

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, auto-generated | Unique identifier |
| section_id | UUID | FK → sections.id, CASCADE | Parent section |
| name | TEXT | NOT NULL | Topic title (e.g., "The Triangle Trick") |
| description | TEXT | nullable | Brief description (shown on topic card) |
| order | SMALLINT | NOT NULL | Display order within section (1-based) |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |

### RLS Policy

```sql
-- Add to supabase/schemas/rls-policies.sql

-- Topics: Public read (like courses/sections/lessons)
CREATE POLICY "Topics are viewable by everyone"
    ON public.topics FOR SELECT
    USING (true);
```

### Index

```sql
-- Add to supabase/schemas/indexes.sql

CREATE INDEX idx_topics_section_id ON public.topics(section_id);
```

## Modified Table: lessons

**Change**: Replace `section_id` with `topic_id` foreign key.

### Schema Modification

```sql
-- Modify in supabase/schemas/tables.sql

CREATE TABLE public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID REFERENCES public.topics(id) ON DELETE CASCADE,  -- CHANGED from section_id
    name TEXT NOT NULL,
    lesson_type TEXT CHECK (lesson_type IN ('theory', 'practice')),
    order SMALLINT NOT NULL,  -- RENAMED from lesson_order
    created_at TIMESTAMPTZ DEFAULT NOW()
    -- REMOVED: description, duration_minutes (now at topic level)
);
```

### Index Update

```sql
-- Replace in supabase/schemas/indexes.sql

-- Remove: CREATE INDEX idx_lessons_section_id ON public.lessons(section_id);
-- Add:
CREATE INDEX idx_lessons_topic_id ON public.lessons(topic_id);
```

## Modified Table: user_course_progress

**Change**: Add `current_topic_id` column.

### Schema Modification

```sql
-- Modify in supabase/schemas/tables.sql

CREATE TABLE public.user_course_progress (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ,
    current_section_id UUID REFERENCES public.sections(id),
    current_topic_id UUID REFERENCES public.topics(id),  -- NEW
    current_lesson_id UUID REFERENCES public.lessons(id),
    PRIMARY KEY (user_id, course_id)
);
```

## TypeScript Types

### New Type: Topic

```typescript
// Add to types/topic.ts (new file)

import type { Tables } from './database';

export type Topic = Tables<'topics'>;
// Fields: id, section_id, name, description, order, created_at

export type TopicStatus = 'completed' | 'active' | 'locked';

export type TopicWithStatus = Topic & {
  status: TopicStatus;
  lessons: LessonWithStatus[];
};
```

### Modified Type: Lesson

```typescript
// Update types/lesson.ts

import type { Tables } from './database';

export type Lesson = Tables<'lessons'>;
// Fields: id, topic_id, name, lesson_type, order, created_at
// REMOVED: description, duration_minutes (now at topic level)

export type LessonStatus = 'complete' | 'current' | 'locked';

export type LessonWithStatus = Lesson & {
  status: LessonStatus;
};

// Remove LessonListData - will be replaced by TopicListData
```

### New Type: Section with Topics

```typescript
// Add to types/section.ts (new file)

import type { Tables } from './database';
import type { TopicWithStatus } from './topic';

export type Section = Tables<'sections'>;

export type SectionStatus = 'complete' | 'current' | 'locked';

export type SectionWithTopics = Section & {
  status: SectionStatus;
  topics: TopicWithStatus[];
};
```

### Modified Type: UserCourseProgress

```typescript
// Update in types/progress.ts or database.ts (auto-generated)

export type UserCourseProgress = {
  user_id: string;
  course_id: string;
  completed_at: string | null;
  current_section_id: string | null;
  current_topic_id: string | null;  // NEW
  current_lesson_id: string | null;
};
```

## State Transitions

### Topic Status

```
┌──────────┐     complete all      ┌───────────┐
│  locked  │ ←─────────────────── │   active   │
└──────────┘     lessons in       └───────────┘
     │           prior topic            │
     │                                  │
     │  previous topic completes        │  all lessons complete
     │                                  │
     ▼                                  ▼
┌──────────┐                      ┌───────────┐
│  active  │ ────────────────────→│ completed │
└──────────┘                      └───────────┘
```

### Lesson Status

```
┌──────────┐     complete current   ┌─────────┐
│  locked  │ ←───────────────────  │ current │
└──────────┘     lesson             └─────────┘
     │                                   │
     │  previous lesson completes        │  lesson finished
     │                                   │
     ▼                                   ▼
┌──────────┐                        ┌──────────┐
│ current  │ ──────────────────────→│ complete │
└──────────┘                        └──────────┘
```

## Validation Rules

1. **Topic order uniqueness**: `(section_id, order)` must be unique
2. **Lesson order uniqueness**: `(topic_id, order)` must be unique
3. **Max lessons per topic**: 1 theory + 0-5 exercises = up to 6 total (enforced in seed data, not DB constraint)

**Note**: First lesson may be theory or recap (no strict ordering constraint by lesson_type)

## Migration Strategy

1. Create `topics` table
2. Insert topic records grouping existing lessons
3. Update `lessons` table: add `topic_id`, remove `section_id`
4. Update `user_course_progress`: add `current_topic_id`
5. Backfill `current_topic_id` based on `current_lesson_id`

**Note**: This is greenfield (seed data restructure), not live data migration. Use `supabase db reset` to apply.
