# Data Model: Schema-First Database Workflow

**Date**: 2026-01-05
**Feature**: Schema-First Database Workflow

## Overview

This feature is **meta** - it defines how we manage the database schema, not new data entities. This document describes the artifact relationships and file structure.

## Artifact Relationships

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTHORITATIVE SOURCE                          │
│  supabase/schemas/*.sql                                         │
│  (Tables, Functions, RLS Policies, Indexes)                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ supabase db diff
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    GENERATED ARTIFACTS                           │
│  supabase/migrations/YYYYMMDDHHMMSS_*.sql                       │
│  (Incremental changes, auto-generated)                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Manual review required
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    APPLIED STATE                                 │
│  PostgreSQL database (local or remote)                          │
└─────────────────────────────────────────────────────────────────┘
```

## Schema File Structure

Based on research decision (Option A: By Entity Type):

```
supabase/schemas/
├── extensions.sql           # CREATE EXTENSION statements
├── tables.sql               # All CREATE TABLE statements
├── indexes.sql              # All CREATE INDEX statements
├── functions.sql            # All CREATE FUNCTION statements
├── rls-policies.sql         # All CREATE POLICY statements
└── auth-triggers.sql        # Auth triggers (marked MANUAL)
```

**Load Order**: Controlled by `schema_paths` array in `supabase/config.toml` (not file name prefixes).

### File Contents

#### extensions.sql
- `uuid-ossp` extension
- Any future extensions

#### tables.sql
All 15 tables in dependency order:
1. `users` (references auth.users)
2. `courses`
3. `sections` (references courses)
4. `lessons` (references sections)
5. `screens` (references lessons)
6. `practice_options`
7. `lesson_practice` (references lessons, practice_options)
8. `user_streaks` (references users)
9. `user_lesson_progress` (references users, lessons)
10. `user_course_progress` (references users, courses, sections, lessons)
11. `user_exercise_mistakes` (references users, screens)
12. `user_practice` (references users, practice_options)
13. `user_activities` (references users)

Each table includes:
- Column definitions
- Primary keys
- Foreign keys
- Check constraints
- `ENABLE ROW LEVEL SECURITY` statement

#### indexes.sql
All indexes:
- `idx_screens_lesson_id`
- `idx_lesson_practice_lesson`
- `idx_lesson_practice_practice`
- `idx_user_practice_active`
- `idx_user_practice_suggestions`
- `idx_user_activities_feed`
- `idx_mistakes_cross_lesson_review`

#### functions.sql
All functions and their triggers:
- `handle_new_user()` + trigger definition comment (actual trigger in auth-triggers.sql)
- `mark_practice_completed()`
- `on_lesson_completed()` + `trg_lesson_completed`
- `complete_lesson()` RPC
- `update_last_login()` RPC

#### rls-policies.sql
All RLS policies grouped by table:
- Users policies (2)
- Content policies (6)
- Progress policies (11)

#### auth-triggers.sql
Auth-schema triggers (CLI cannot diff these):
```sql
-- MANUAL: CLI cannot diff auth triggers. Any changes here require manual migration.
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

## Documentation Artifacts

| File | Purpose | Location |
|------|---------|----------|
| Constitution principle | Non-negotiable schema-first rule | `.specify/memory/constitution.md` |
| Project context section | Detailed workflow + caveats | `docs/project-context.md` |
| Supabase agent docs | Quick reference for agents | `supabase/CLAUDE.md`, `supabase/AGENTS.md` |

## Migration Lifecycle

```
1. Developer modifies schema file
         │
         ▼
2. Stop local Supabase: `supabase stop`
         │
         ▼
3. Generate migration: `supabase db diff -f <name>`
         │
         ▼
4. Review migration against checklist
         │
         ├── Pass → Apply: `supabase db reset`
         │
         └── Fail → Fix migration manually, re-review
```

## Validation Rules

| Rule | Enforcement |
|------|-------------|
| Schema files are authoritative | Code review |
| Migrations are generated, not hand-written | Code review |
| All migrations reviewed before apply | Code review checklist |
| Auth triggers managed manually | Comment markers in schema files |
