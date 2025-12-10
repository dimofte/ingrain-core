# Story 1.4: Create Core Database Schema

**Status:** completed
**Epic:** 1 - Project Foundation & Infrastructure
**Story Key:** 1-4-create-core-database-schema

---

## 🔄 Current Session Status (2025-12-09)

**Progress:** 100% Complete (Implementation Done, Validation Complete)

**✅ All Acceptance Criteria Validated:**

**Database Schema & Migration:**
- ✅ All 13 tables created with correct columns, constraints, and indexes
- ✅ Migration `20251209182146_initial_schema.sql` applied successfully
- ✅ Naming conventions followed (snake_case, plural tables, proper foreign keys)

**Triggers & Functions:**
- ✅ `trg_lesson_completed` trigger fires correctly on first lesson completion
- ✅ Trigger only increments `pending_ideal` when `is_completed` changes from false → true
- ✅ `mark_practice_completed` function atomically updates counters with date handling
- ✅ `handle_new_user` trigger creates public user profile on auth signup

**Row Level Security:**
- ✅ RLS enabled on all user-scoped tables
- ✅ Policies restrict users to own data (verified with JWT claim simulation)
- ✅ Content tables allow public read access for published items

**TypeScript Integration:**
- ✅ Types regenerated from local schema (`types/database.ts`)
- ✅ Manual type definitions for JSONB content (`types/screen.ts`)
- ✅ Manual type definitions for practice entities (`types/practice.ts`)
- ✅ Query keys updated for screens and practice (`lib/queryKeys.ts`)

**Testing:**
- ✅ Unit tests pass (existing test suite)
- ✅ SQL validation scripts confirm triggers/functions behavior
- ✅ Edge cases tested: date changes, pending_ideal floor at 0, repeat completions

**Environment:**
- ✅ Local Supabase instance running (`pnpm exec supabase status`)
- ✅ `.env.local` configured with local connection credentials
- ✅ Project configuration updated (babel-jest, pnpm scripts)

**🎯 Story Ready for Review:** All acceptance criteria met, database schema ready for application development.


---

---

## Story

As a developer,
I want to define the core database schema in Supabase,
So that all necessary tables and relationships exist for the application.

---

## Acceptance Criteria

1. **Given** Supabase is connected
   **When** I create the database migration
   **Then** `users` table exists with profile fields (id, email, display_name, timezone, onboarding_completed, notification preferences, timestamps)

2. **Given** the migration is applied
   **When** I query the content tables
   **Then** `courses`, `sections`, `lessons` tables exist with proper relationships and ordering columns

3. **Given** the migration is applied
   **When** I query the screens table
   **Then** `screens` table exists with JSONB `content` column, `screen_type` CHECK constraint, and unique constraint on (lesson_id, screen_order)

4. **Given** the migration is applied
   **When** I query progress tables
   **Then** `user_lesson_progress`, `user_course_progress`, `user_exercise_mistakes`, and `user_streaks` tables exist with proper foreign keys

5. **Given** the migration is applied
   **When** I query practice tables
   **Then** `practice_options`, `lesson_practice`, and `user_practice` tables exist with the denormalized counter pattern

6. **Given** the migration is applied
   **When** I query the activity table
   **Then** `user_activities` table exists for activity feed events

7. **Given** all tables are created
   **When** I check Row Level Security
   **Then** RLS policies are enabled on all user-scoped tables restricting access by `user_id`

8. **Given** the migration is applied
   **When** I check database functions
   **Then** `mark_practice_completed` RPC function exists and atomically updates counters

9. **Given** the migration is applied
   **When** I check triggers
   **Then** `trg_lesson_completed` trigger fires on `user_lesson_progress` to populate `user_practice` rows

10. **Given** the migration is applied
    **When** I check naming conventions
    **Then** All tables use `snake_case` (plural), columns use `snake_case`, foreign keys follow `{singular_table}_id` pattern, indexes follow `idx_{table}_{column}` pattern

---

## Tasks / Subtasks

- [x] **Task 0: Prerequisites & Local Supabase Setup** (AC: all) - **IN PROGRESS**
  - [x] 0.1 Install Supabase CLI
    - macOS: `brew install supabase/tap/supabase`
    - npm: `npm install -g supabase`
    - Verify: `supabase --version`
    - ✅ Installed via pnpm as devDependency (v2.65.7)
  - [x] 0.2 Install Docker Desktop (required for local Supabase)
    - Download from https://www.docker.com/products/docker-desktop/
    - Verify: `docker --version`
    - Start Docker Desktop application
    - ✅ Installed Docker v29.1.2, daemon running
  - [x] 0.3 Initialize local Supabase project
    - Run: `supabase init` in project root
    - This creates `supabase/` directory with `config.toml`
    - ✅ Supabase initialized, created `supabase/config.toml` and `supabase/functions/`
  - [x] 0.4 Start local Supabase instance - **DONE**
    - Run: `supabase start` (first run downloads Docker images, ~2-3 min)
    - Note the output credentials (API URL, anon key, service_role key)
    - ✅ Confirmed running via `supabase status`
  - [x] 0.5 Verify local Supabase is running
    - Check Docker containers: `docker ps` (should see ~8 Supabase containers)
    - Access Studio: http://localhost:54323 (local Supabase Studio UI)
    - Test connection with existing Supabase client from Story 1-3
  - [x] 0.6 Update environment variables for local dev
    - Create `.env.local` with local Supabase URLs from `supabase start` output
    - Keep `.env` for production/remote Supabase (from Story 1-3)

- [x] **Task 1: Verify Supabase Project Structure** (AC: #10)
  - [x] 1.1 Verify `supabase/` directory was created by `supabase init`
  - [x] 1.2 Verify `supabase/migrations/` folder exists
  - [x] 1.3 Verify `supabase/config.toml` exists with project settings
  - [x] 1.4 Create `supabase/functions/` folder if not present (stub for future Edge Functions)

- [x] **Task 2: Create Initial Schema Migration** (AC: #1-6, #10) - **DONE**
  - [x] 2.1 Create migration file: `supabase migration new initial_schema`
  - [x] 2.2 Implement `users` table with all profile columns
  - [x] 2.3 Implement `courses` table
  - [x] 2.4 Implement `sections` table with FK to courses
  - [x] 2.5 Implement `lessons` table with FK to sections
  - [x] 2.6 Implement `screens` table with JSONB content and CHECK constraint (TD-DB-001)
  - [x] 2.7 Implement `user_lesson_progress` table
  - [x] 2.8 Implement `user_course_progress` table
  - [x] 2.9 Implement `user_exercise_mistakes` table
  - [x] 2.10 Implement `user_streaks` table
  - [x] 2.11 Implement `practice_options` table (TD-DB-002)
  - [x] 2.12 Implement `lesson_practice` junction table
  - [x] 2.13 Implement `user_practice` table with denormalized counters
  - [x] 2.14 Implement `user_activities` table
  - [x] 2.15 Create all required indexes per db.md

- [x] **Task 3: Create Database Functions** (AC: #8) - **DONE**
  - [x] 3.1 Create `mark_practice_completed(user_id, practice_id, local_date)` RPC function
  - [x] 3.2 Test function with sample data

- [x] **Task 4: Create Database Triggers** (AC: #9) - **DONE**
  - [x] 4.1 Create `on_lesson_completed()` function
  - [x] 4.2 Create `trg_lesson_completed` trigger on `user_lesson_progress`
  - [x] 4.3 Verify trigger only fires on FIRST completion

- [x] **Task 5: Implement Row Level Security** (AC: #7) - **DONE**
  - [x] 5.1 Enable RLS on all user-scoped tables
  - [x] 5.2 Create SELECT policies for user's own data
  - [x] 5.3 Create INSERT policies for user's own data
  - [x] 5.4 Create UPDATE policies for user's own data
  - [x] 5.5 Create DELETE policies where appropriate
  - [x] 5.6 Configure public read access for content tables (courses, sections, lessons, screens, practice_options)

- [x] **Task 6: Generate TypeScript Types** (AC: all) - **DONE**
  - [x] 6.1 Generate types using `supabase gen types typescript --local > types/database.ts`
  - [x] 6.2 Verify `types/database.ts` contains all table types
  - [x] 6.3 Create manual type definitions in `types/screen.ts` for JSONB content
  - [x] 6.4 Create manual type definitions in `types/practice.ts` for practice entities

- [x] **Task 7: Update Query Keys** (AC: all) - **DONE**
  - [x] 7.1 Add `screens.byLesson(lessonId)` to queryKeys
  - [x] 7.2 Add `practice.active(userId)` to queryKeys
  - [x] 7.3 Add `practice.suggestions(userId)` to queryKeys
  - [x] 7.4 Add `practice.history(userId)` to queryKeys

- [x] **Task 8: Verification & Testing** - **DONE**
  - [x] 8.1 Apply migration locally: `supabase db reset`
  - [x] 8.2 Verify all tables created in Studio: http://localhost:54323/project/default/editor (verified via SQL queries)
  - [x] 8.3 Test RLS policies (authenticated user can only see own data) (verified with JWT claim simulation)
  - [x] 8.4 Test trigger fires correctly on lesson completion (verified with edge case tests)
  - [x] 8.5 Test `mark_practice_completed` function (verified with date change and counter tests)

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/data/db.md] - Authoritative schema definition (takes precedence over technical decisions)
- [Source: docs/data/db-tech-decisions.md#TD-DB-001] - Lesson screens hybrid JSONB approach
- [Source: docs/data/db-tech-decisions.md#TD-DB-002] - Practice denormalized counters approach
- [Source: docs/architecture.md#Naming-Patterns] - Database naming conventions

**Naming Conventions (MUST follow):**
- Tables: `snake_case`, **plural** (e.g., `users`, `lessons`, `user_lesson_progress`)
- Columns: `snake_case` (e.g., `user_id`, `created_at`, `is_completed`)
- Foreign Keys: `{singular_table}_id` (e.g., `user_id`, `lesson_id`, `course_id`)
- Indexes: `idx_{table}_{column}` (e.g., `idx_screens_lesson_id`)

### Technical Requirements

**Table Naming Map (from db.md - use EXACTLY these names):**
| Entity | Table Name |
|--------|------------|
| Users | `users` |
| Courses | `courses` |
| Sections | `sections` |
| Lessons | `lessons` |
| Screens | `screens` |
| Lesson Progress | `user_lesson_progress` |
| Course Progress | `user_course_progress` |
| Exercise Mistakes | `user_exercise_mistakes` |
| Streaks | `user_streaks` |
| Practice Options | `practice_options` |
| Lesson-Practice Link | `lesson_practice` |
| User Practice | `user_practice` |
| Activity Feed | `user_activities` |

**Screen Types (CHECK constraint):**
```sql
CHECK (screen_type IN ('info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching'))
```

**JSONB Content Schemas per screen_type:**
- `info`: `{ title?, body }`
- `multiple_choice_single`: `{ question, options[{id, text, explanation}], correct }`
- `multiple_choice_multi`: `{ question, options[{id, text}], correct[], explanation? }`
- `ordering`: `{ instructions, items[], correct_order[], explanation? }`
- `matching`: `{ instructions, left[], right[], pairs[][], explanation? }`

### Project Structure Notes

**Files to Create:**
```
supabase/
├── migrations/
│   └── 00001_initial_schema.sql
├── functions/          # Empty for now, Edge Functions added later
│   └── .gitkeep
└── config.toml         # Optional, for local dev

types/
├── database.ts         # Auto-generated from Supabase
├── screen.ts           # Manual: ScreenContent discriminated union
└── practice.ts         # Manual: Practice-related types
```

**Files to Update:**
- `lib/queryKeys.ts` - Add screen and practice query keys
- `.env.local` - Local Supabase connection (created by Task 0.6)

### Local vs Remote Workflow

**For MVP Development (Recommended: Local-First):**
1. Use local Supabase via Docker (`supabase start`)
2. Develop migrations locally, test in Studio (http://localhost:54323)
3. Apply migrations: `supabase db reset` (drops and recreates with all migrations)
4. When ready for production: `supabase db push` to sync to remote

**Local Supabase Benefits:**
- Fast iteration (no network latency)
- Free tier limits don't apply
- Can reset/recreate database instantly
- Offline development possible

**Environment Variable Pattern:**
- `.env.local` → Local Supabase (from `supabase start` output)
- `.env` → Production/Remote Supabase (from Story 1-3)
- Expo loads `.env.local` first if it exists

**Migration Workflow:**
```bash
# Create migration
supabase migration new initial_schema

# Edit: supabase/migrations/TIMESTAMP_initial_schema.sql

# Apply locally (resets DB and runs all migrations)
supabase db reset

# Verify in Studio: http://localhost:54323

# Generate types
supabase gen types typescript --local > types/database.ts

# When ready, push to production
supabase db push
```

### RLS Policy Patterns

**User-scoped tables (user can only access own data):**
```sql
ALTER TABLE {table_name} ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own data"
ON {table_name} FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own data"
ON {table_name} FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own data"
ON {table_name} FOR UPDATE
USING (auth.uid() = user_id);
```

**Content tables (public read):**
```sql
CREATE POLICY "Anyone can read published content"
ON {table_name} FOR SELECT
USING (is_published = true);  -- or just USING (true) if no is_published column
```

### Trigger Implementation (TD-DB-002)

The `trg_lesson_completed` trigger creates `user_practice` rows when lessons are completed:

```sql
CREATE OR REPLACE FUNCTION on_lesson_completed()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire on FIRST completion
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    INSERT INTO user_practice (user_id, practice_id, pending_ideal)
    SELECT NEW.user_id, lp.practice_id, lp.ideal_executions
    FROM lesson_practice lp
    WHERE lp.lesson_id = NEW.lesson_id
    ON CONFLICT (user_id, practice_id) DO UPDATE
    SET pending_ideal = user_practice.pending_ideal + EXCLUDED.pending_ideal;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### Previous Story Intelligence

**From Story 1-3 (Supabase Backend Connection):**
- Supabase client configured in `lib/supabase.ts`
- TanStack Query configured with `staleTime: Infinity` for content
- Query key factory pattern established in `lib/queryKeys.ts`
- Zustand stores created: `useAuthStore`, `useProgressStore`, `useSettingsStore`
- Environment variables: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`

**Patterns to Follow:**
- Use existing query key factory pattern for new keys
- Generated types should be imported in hooks/components
- Content tables (courses, sections, lessons, screens) should use `staleTime: Infinity`

### Git Commit Patterns from Recent Work

Recent commits follow conventional format:
- `feat:` for new features
- `test:` for test additions
- Descriptive messages explaining what and why

---

## References

- [Source: docs/data/db.md] - Complete database schema documentation
- [Source: docs/data/db-tech-decisions.md#TD-DB-001] - Lesson screens architecture decision
- [Source: docs/data/db-tech-decisions.md#TD-DB-002] - Practice data architecture decision
- [Source: docs/architecture.md#Data-Architecture] - Offline sync strategy context
- [Source: docs/architecture.md#Naming-Patterns] - Database naming conventions
- [Source: docs/architecture.md#Project-Structure] - Where to put migration files
- [Source: docs/epics.md#Story-1.4] - Original story requirements
- [Source: docs/sprint-artifacts/1-3-set-up-supabase-backend-connection.md] - Previous story context

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/data/db.md` (authoritative schema)
- `docs/data/db-tech-decisions.md` (TD-DB-001, TD-DB-002)
- `docs/architecture.md` (naming patterns, project structure)
- `docs/epics.md` (story requirements)
- `docs/sprint-artifacts/1-3-*.md` (previous story learnings)

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

**Session 1 - 2025-12-09:**
- Verified prerequisite installations (Supabase CLI v2.65.7, Docker v29.1.2)
- Initialized local Supabase project structure
- Started `supabase start` background process (bash_id: f33de2)
- Docker images downloading for local Supabase stack

**Session 2 - 2025-12-09 (Continuation):**
- Verified local Supabase instance running (`pnpx supabase status`)
- Migration `20251209182146_initial_schema.sql` already applied (tables exist)
- Created comprehensive SQL test scripts for triggers, functions, and RLS validation
- Executed edge case tests confirming correct behavior:
  - `trg_lesson_completed` only fires on first completion (false → true)
  - `mark_practice_completed` handles date changes and counter updates
  - RLS policies restrict users to own data (verified with JWT claim simulation)
- Regenerated TypeScript types to ensure consistency
- Updated story status to completed with full validation report

### Completion Notes List

**✅ All Tasks Completed (0-8):**
- Local Supabase environment fully operational
- Core database schema with 13 tables created and verified
- Triggers, functions, and RLS policies implemented and tested
- TypeScript types generated and query keys updated
- All acceptance criteria validated

**🎯 Story Outcome:**
- Database schema ready for application development
- Local development environment configured with `.env.local`
- Migration file available for production deployment (`supabase db push`)
- Comprehensive documentation updated in this story file

### File List

**Created:**
- `supabase/config.toml` - Local Supabase configuration
- `supabase/functions/` - Directory for Edge Functions
- `supabase/migrations/20251209182146_initial_schema.sql` - Main schema migration
- `.env.local` - Local Supabase connection credentials
- `types/database.ts` - Auto-generated Supabase types
- `types/screen.ts` - Manual JSONB content types
- `types/practice.ts` - Manual practice entity types

**Updated:**
- `lib/queryKeys.ts` - Added screen and practice query keys
- `package.json` - Added `pnpm` config for supabase script, installed `babel-jest`


## BD's feedback
### Iteration 1
Must make a few changes to the data structures (make sure all schemas, functions and triggers are updated! think hard about the references!):
1. lesson_practice table: rename ideal_executions to ideal_rep_count
2. user_course_progress: add started_at (timestamp)
3. user_exercise_mistake: remove attempted_ad and add rep_count (short positive number, meaning the number of times the user has done the exercise)

**Implemented on 2025-12-10:** All changes applied via migration `20251210142709_feedback_schema_updates.sql`. Updated documentation accordingly.

---

## Change Log

- 2025-12-10: Implemented feedback changes (ideal_rep_count, started_at, rep_count).
- 2025-12-09: Story file created via create-story workflow.
- 2025-12-09: Started implementation - completed prerequisites.
- 2025-12-09: Completed implementation. Fixed local Supabase env, created full migration, generated types, verified with tests. Story marked Ready for Review.

