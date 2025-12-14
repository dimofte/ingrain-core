# Data Model: Core Schema

**Source**: [db.md](../../docs/data/db.md), [db-tech-decisions.md](../../docs/data/db-tech-decisions.md)

## Entity Overview

| Table | Purpose |
|-------|---------|
| `users` | User accounts and preferences |
| `courses` | Top-level learning content containers |
| `sections` | Groups of lessons within a course |
| `lessons` | Individual learning units |
| `screens` | Content screens within lessons (JSONB content) |

## Content Tables

### courses

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `name` | TEXT | Course title |
| `description` | TEXT | Course description |
| `image_url` | TEXT | Course image |
| `is_published` | BOOLEAN | Available to users |
| `created_at` | TIMESTAMPTZ | Creation timestamp |

### sections

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `course_id` | UUID | → courses.id |
| `name` | TEXT | Section title |
| `description` | TEXT | Section description |
| `section_order` | SMALLINT | Order within course |

### lessons

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `section_id` | UUID | → sections.id |
| `name` | TEXT | Lesson title |
| `description` | TEXT | Brief description |
| `duration_minutes` | SMALLINT | Estimated time |
| `lesson_type` | TEXT | 'theory' or 'practice' |
| `lesson_order` | SMALLINT | Order within section |

### screens (TD-DB-001)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `lesson_id` | UUID | → lessons.id |
| `screen_order` | SMALLINT | Order within lesson |
| `screen_type` | TEXT | 'info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching' |
| `content` | JSONB | Type-specific content |

**Content JSONB by screen_type**:

- **info**: `{ title?, body }`
- **multiple_choice_single**: `{ question, options[{id, text, explanation}], correct }`
- **multiple_choice_multi**: `{ question, options[{id, text}], correct[], explanation? }`
- **ordering**: `{ instructions, items[], correct_order[], explanation? }`
- **matching**: `{ instructions, left[], right[], pairs[][], explanation? }`

## User Tables

### users

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key (Supabase Auth) |
| `email` | TEXT | User's email |
| `display_name` | TEXT | Optional display name |
| `timezone` | TEXT | User's timezone |
| `onboarding_completed` | BOOLEAN | Finished onboarding |
| `notifications_enabled` | BOOLEAN | Global notification toggle |
| `notification_time` | TIME | Preferred notification time |

## Naming Conventions

- **Tables**: snake_case, plural (`users`, `lessons`)
- **Columns**: snake_case (`user_id`, `created_at`)
- **Foreign Keys**: `{singular_table}_id`
- **Indexes**: `idx_{table}_{column}`

## TypeScript Types

```typescript
type ScreenType =
  | 'info'
  | 'multiple_choice_single'
  | 'multiple_choice_multi'
  | 'ordering'
  | 'matching';

interface Screen {
  id: string;
  lesson_id: string;
  screen_order: number;
  screen_type: ScreenType;
  content: ScreenContent;
}
```

See [db-tech-decisions.md](../../docs/data/db-tech-decisions.md) for full TypeScript types and query patterns.
