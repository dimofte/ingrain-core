# Tasks: Schema-First Database Workflow

**Input**: Design documents from `/specs/004-schema-first-db/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: Not required (documentation/process feature)

**Organization**: Tasks grouped by user story. Note: US3 (Schema Files) is P2 but executed first as it's a prerequisite for documentation and verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Exact file paths included in descriptions

---

## Phase 1: Setup

**Purpose**: Create directory structure and configure schema paths

- [x] T001 Create schemas directory at `supabase/schemas/`
- [x] T002 Update `supabase/config.toml` to add `schema_paths` array in `[db.migrations]` section

**Checkpoint**: Directory structure ready for schema files

---

## Phase 2: User Story 3 - Schema Files Organized by Entity Type (Priority: P2) 🎯 PREREQUISITE

**Goal**: Create organized schema files from existing migrations

**Independent Test**: Navigate to `supabase/schemas/` and verify 6 logically named files exist

**Why first**: Schema files must exist before documentation can reference them and before verification can validate them

### Implementation for User Story 3

- [x] T003 [US3] Run `supabase db dump --local -f /tmp/schema-dump.sql` to capture current state
- [x] T004 [P] [US3] Create `supabase/schemas/extensions.sql` with `uuid-ossp` extension
- [x] T005 [P] [US3] Create `supabase/schemas/tables.sql` with all 13 tables in dependency order (users, courses, sections, lessons, screens, practice_options, lesson_practice, user_streaks, user_lesson_progress, user_course_progress, user_exercise_mistakes, user_practice, user_activities)
- [x] T006 [P] [US3] Create `supabase/schemas/indexes.sql` with all 7 indexes (idx_screens_lesson_id, idx_lesson_practice_lesson, idx_lesson_practice_practice, idx_user_practice_active, idx_user_practice_suggestions, idx_user_activities_feed, idx_mistakes_cross_lesson_review)
- [x] T007 [P] [US3] Create `supabase/schemas/functions.sql` with all functions (handle_new_user, mark_practice_completed, on_lesson_completed, complete_lesson, update_last_login) and non-auth triggers (trg_lesson_completed)
- [x] T008 [P] [US3] Create `supabase/schemas/rls-policies.sql` with all 19 RLS policies grouped by table
- [x] T009 [P] [US3] Create `supabase/schemas/auth-triggers.sql` with `on_auth_user_created` trigger and `-- MANUAL: CLI cannot diff this` comment

**Checkpoint**: All 6 schema files created and organized by entity type

---

## Phase 3: User Story 4 - Schema Verification (Priority: P2)

**Goal**: Verify schema files are correct using dual-method check

**Independent Test**: Run `supabase db reset` followed by `supabase db diff --local` and confirm no differences

### Implementation for User Story 4

- [x] T010 [US4] Stop local Supabase with `supabase stop`
- [x] T011 [US4] Reset database with `supabase db reset` to apply schema files
- [x] T012 [US4] Run `supabase db diff --local` to verify no differences between schema and DB state
- [x] T013 [US4] Compare schema files against `/tmp/schema-dump.sql` for semantic equivalence

**Checkpoint**: Schema files verified as correct - match existing database state

---

## Phase 4: User Story 1 - Agent Follows Schema-First Workflow (Priority: P1)

**Goal**: Document the schema-first workflow so agents know to edit schemas before generating migrations

**Independent Test**: Ask a new agent to add a table - it should find clear instructions to edit schema files first

### Implementation for User Story 1

- [x] T014 [US1] Add Principle VII (Schema-First Database) to `.specify/memory/constitution.md` with prominent placement and warning language
- [x] T015 [US1] Add "Database Schema Management" section to `docs/project-context.md` with step-by-step workflow (modify schema → stop supabase → db diff → review → reset)
- [x] T016 [P] [US1] Create `supabase/CLAUDE.md` with schema-first quick reference for Claude agents
- [x] T017 [P] [US1] Create `supabase/AGENTS.md` with generic schema-first quick reference for other agents

**Checkpoint**: Agents reading project docs will find clear schema-first workflow instructions

---

## Phase 5: User Story 2 - Developer Reviews Generated Migrations (Priority: P1)

**Goal**: Document known CLI caveats and migration review checklist

**Independent Test**: Generate a test migration and verify reviewer can find checklist of what to verify

### Implementation for User Story 2

- [x] T018 [US2] Add CLI caveats section to `docs/project-context.md` listing all 10 known limitations with workarounds
- [x] T019 [US2] Add migration review checklist to `docs/project-context.md` covering: auth triggers present, RLS changes correct, no unexpected DROPs, functions complete, indexes included
- [x] T020 [US2] Add "Non-Diffable Entities" section to `docs/project-context.md` specifying what must be managed via manual migrations (auth triggers, realtime publications, ALTER POLICY, custom domains, schema privileges)

**Checkpoint**: Documentation includes complete CLI caveats and actionable review checklist

---

## Phase 6: Polish & Consolidation

**Purpose**: Consolidate migrations and final verification

- [x] T021 Archive existing 8 migrations by moving to `supabase/migrations/archive/`
- [x] T022 Create consolidated baseline migration `supabase/migrations/20260106120000_baseline_schema.sql` from schema files
- [x] T023 Verify clean state: `supabase stop && supabase db reset` applies without errors
- [x] T024 Final diff check: `supabase db diff --local` shows no differences (cosmetic comment diffs only)
- [ ] T025 Manual smoke test: verify existing app functionality still works

**Checkpoint**: Migration consolidation complete, clean baseline established

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - start immediately
- **Phase 2 (US3 - Schema Files)**: Depends on Phase 1
- **Phase 3 (US4 - Verification)**: Depends on Phase 2
- **Phase 4 (US1 - Workflow Docs)**: Depends on Phase 2 (needs schema files to reference)
- **Phase 5 (US2 - Review Docs)**: Can run in parallel with Phase 4
- **Phase 6 (Polish)**: Depends on Phases 3, 4, 5

### User Story Dependencies

- **US3 (Schema Files)**: Foundational - no other story dependencies
- **US4 (Verification)**: Depends on US3 completion
- **US1 (Workflow Docs)**: Can start after US3 (references schema file paths)
- **US2 (Review Docs)**: Independent of other stories, can run in parallel with US1

### Within Each User Story

- Schema files (T004-T009) can all run in parallel [P]
- Documentation files (T016-T017) can run in parallel [P]
- Verification tasks (T010-T013) must run sequentially

### Parallel Opportunities

```
# After Phase 1 completes, launch all schema file tasks in parallel:
T004, T005, T006, T007, T008, T009  # All [P] marked

# After Phase 2 completes, US1 and US2 can run in parallel:
# Team A: T014, T015, T016, T017 (US1)
# Team B: T018, T019, T020 (US2)

# Within US1, agent docs can be parallel:
T016, T017  # Both [P] marked
```

---

## Parallel Example: Phase 2 (Schema Files)

```bash
# Launch all schema file creation tasks together:
Task: "Create supabase/schemas/extensions.sql"
Task: "Create supabase/schemas/tables.sql"
Task: "Create supabase/schemas/indexes.sql"
Task: "Create supabase/schemas/functions.sql"
Task: "Create supabase/schemas/rls-policies.sql"
Task: "Create supabase/schemas/auth-triggers.sql"
```

---

## Implementation Strategy

### MVP First (Schema Files + Core Documentation)

1. Complete Phase 1: Setup
2. Complete Phase 2: US3 (Schema Files)
3. Complete Phase 3: US4 (Verification)
4. **STOP and VALIDATE**: Schema files work correctly
5. If needed, can stop here with manual documentation

### Full Implementation

1. Setup → Schema Files → Verification (Phases 1-3)
2. Add Workflow Docs (Phase 4: US1) → Agents can now follow process
3. Add Review Docs (Phase 5: US2) → Reviewers have checklist
4. Consolidate (Phase 6) → Clean baseline, archived history

### Incremental Delivery

1. **After Phase 3**: Schema files exist and work
2. **After Phase 4**: Agents know the workflow
3. **After Phase 5**: Reviewers have checklists
4. **After Phase 6**: Clean migration history

---

## Summary

| Phase | User Story | Tasks | Parallel? |
|-------|------------|-------|-----------|
| 1 | Setup | T001-T002 | No |
| 2 | US3 (Schema Files) | T003-T009 | Yes (T004-T009) |
| 3 | US4 (Verification) | T010-T013 | No |
| 4 | US1 (Workflow Docs) | T014-T017 | Yes (T016-T017) |
| 5 | US2 (Review Docs) | T018-T020 | No |
| 6 | Polish | T021-T025 | No |

**Total Tasks**: 25
**Parallelizable Tasks**: 8 (T004-T009, T016-T017)
