# Research: Schema-First Database Workflow

**Date**: 2026-01-05
**Feature**: Schema-First Database Workflow
**Spec**: [spec.md](./spec.md)

## Research Questions

### 1. Schema File Organization Options

**Context**: The spec requires schema files to be "organized into logically named files" (FR-005). User requested 2-3 options for how to break up the schema during planning.

**Current Schema Analysis** (from 8 existing migrations):

| Domain | Tables | Functions |
|--------|--------|-----------|
| **Content** | courses, sections, lessons, screens, practice_options, lesson_practice | - |
| **User Profile** | users, user_streaks | handle_new_user() |
| **User Progress** | user_lesson_progress, user_course_progress, user_exercise_mistakes, user_practice, user_activities | on_lesson_completed(), mark_practice_completed(), complete_lesson(), update_last_login() |

---

#### Option A: By Entity Type (Recommended)

```
supabase/schemas/
├── extensions.sql           # Extensions (uuid-ossp)
├── tables.sql               # All table definitions
├── indexes.sql              # All indexes
├── functions.sql            # All functions and triggers
├── rls-policies.sql         # All RLS policies
└── auth-triggers.sql        # Auth triggers (CLI caveat - manual only)
```

Load order is controlled via `schema_paths` in `supabase/config.toml`, not numeric prefixes.

**Pros**:
- Simple mental model - one file per "type" of SQL object
- Easy to find any table, function, or policy
- Matches how pg_dump organizes output (easier verification)
- Minimizes cross-file dependencies

**Cons**:
- Large tables.sql file as schema grows
- Domain context lost (user tables mixed with content tables)

**Recommended because**: Matches Supabase's own declarative schema documentation pattern and simplifies `db diff` verification since pg_dump outputs by type.

---

#### Option B: By Domain

```
supabase/schemas/
├── 00-extensions.sql        # Extensions
├── 01-content.sql           # courses, sections, lessons, screens + RLS
├── 02-practice.sql          # practice_options, lesson_practice + RLS
├── 03-users.sql             # users, user_streaks + handle_new_user + RLS
├── 04-progress.sql          # user_*_progress, user_activities + functions + RLS
├── 05-auth-triggers.sql     # Auth triggers (manual only)
└── 06-indexes.sql           # All indexes (shared)
```

**Pros**:
- Domain cohesion - related entities together
- Easier for domain-focused changes
- Clear ownership boundaries

**Cons**:
- Cross-domain dependencies require careful ordering (users must exist before progress)
- Functions that span domains (where do they go?)
- RLS policies scattered across files

---

#### Option C: Hybrid (Type + Domain for Tables)

```
supabase/schemas/
├── 00-extensions.sql
├── 10-tables-content.sql    # Content domain tables
├── 11-tables-users.sql      # User domain tables
├── 12-tables-progress.sql   # Progress domain tables
├── 20-indexes.sql           # All indexes
├── 30-functions.sql         # All functions
├── 40-triggers.sql          # All triggers (except auth)
├── 50-rls-policies.sql      # All RLS policies
└── 90-auth-triggers.sql     # Auth triggers (manual)
```

**Pros**:
- Tables organized by domain for discoverability
- Shared concerns (functions, policies) centralized
- Number prefixes provide clear load order
- Scalable - can add more domain files as needed

**Cons**:
- More files to navigate
- Slightly more complex mental model

---

### Decision: Option A (By Entity Type)

**Rationale**:
1. **Simplicity**: Easiest to understand and maintain for a small-to-medium schema
2. **Verification**: Output structure matches pg_dump, making dual-method verification straightforward
3. **Supabase alignment**: Matches patterns in Supabase's declarative schema documentation
4. **Future flexibility**: Can refactor to Option C later if schema grows significantly

**Alternatives rejected**:
- Option B rejected: Cross-domain dependencies make file ordering fragile
- Option C rejected: Adds complexity without sufficient benefit at current schema size (~15 tables)

---

### 2. Migration Consolidation Strategy

**Context**: FR-011 requires consolidating 8 existing migrations into a single baseline.

**Decision**: Generate consolidated schema using `supabase db dump --local`, then manually verify.

**Rationale**:
- `db dump` captures current state accurately
- Single baseline migration is cleaner than replaying 8 migrations
- Manual verification catches any drift between migrations and actual state

**Verification approach**:
1. Run `supabase db dump --local -f schema-dump.sql`
2. Compare against manually consolidated schema files
3. Apply schema files to fresh database
4. Run `supabase db diff --local` - should show no differences

---

### 3. Auth Trigger Handling

**Context**: Auth triggers (`on_auth_user_created`) are a known CLI blind spot (caveat #1).

**Decision**: Document as "manual migration only" but include in schema files with `-- MANUAL: CLI cannot diff this` comment.

**Rationale**:
- Schema files remain authoritative (full picture of desired state)
- Comment alerts agents/developers that this section requires manual migration handling
- Prevents accidental omission during schema review

---

### 4. File Naming Convention

**Decision**: Use descriptive names without numeric prefixes. Order is controlled by `schema_paths` array in `supabase/config.toml`.

**Rationale**:
- Supabase CLI supports explicit ordering via `schema_paths` config
- Cleaner file names (no `00-`, `01-` prefixes)
- Order can be changed without renaming files
- Config makes load order explicit and self-documenting

**Implementation**:
```toml
# supabase/config.toml
[db.migrations]
schema_paths = [
  "./schemas/extensions.sql",
  "./schemas/tables.sql",
  "./schemas/indexes.sql",
  "./schemas/functions.sql",
  "./schemas/rls-policies.sql",
  "./schemas/auth-triggers.sql"
]
```

---

## Summary

| Question | Decision |
|----------|----------|
| Schema organization | Option A: By Entity Type |
| Consolidation method | `supabase db dump` + manual verification |
| Auth trigger handling | Include in schemas with MANUAL comment |
| File naming | Descriptive names; order via `schema_paths` in config.toml |
