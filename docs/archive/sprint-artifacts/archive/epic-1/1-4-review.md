# Story 1-4 Code Review: Create Core Database Schema

**Reviewer:** Claude Opus 4.5
**Date:** 2025-12-09
**Status:** Review Complete

---

## Summary

Story 1-4 implementation is **largely complete** and functional. The migration creates all 13 required tables with proper relationships, RLS policies, triggers, and functions. However, there are several issues ranging from minor inconsistencies to potential bugs that should be addressed.

**Overall Assessment:** Good implementation with some issues to fix.

---

## Critical Issues (Should Fix)

### 1. TypeScript Database Types File Contains Debug Output

**Location:** `types/database.ts:1`

**Issue:** The generated types file starts with `Connecting to db 5432` which is debug output from the `supabase gen types` command. This will cause TypeScript compilation errors.

**Impact:** TypeScript compilation will fail when importing from this file.

**Fix:** Regenerate the types file and strip the debug line:
```bash
pnpx supabase gen types typescript --local > types/database.ts
# Then manually remove line 1 if it contains debug output
```

---

### 2. Column Name Mismatch: `user_exercise_mistakes.attempted_at` vs `attempted_count`

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:105`

**Issue:** The db.md documentation specifies a column named `attempted_count` (TIMESTAMPTZ type in docs), but the migration uses `attempted_at`.

**db.md says:**
```
| `attempted_count` | TIMESTAMPTZ | When attempt was made |
```

**Migration has:**
```sql
attempted_at TIMESTAMPTZ DEFAULT NOW()
```

**Impact:** Documentation inconsistency. The column name `attempted_at` is actually more accurate for the described purpose (timestamp), so this may be a documentation bug rather than implementation bug.

**Recommendation:** Update db.md to use `attempted_at` since that name better reflects its purpose.

---

### 3. Missing RLS INSERT Policy for `user_activities`

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:308`

**Issue:** Users have SELECT policy but no INSERT policy for `user_activities`. The trigger functions insert activities, but if client code ever needs to insert activities directly, it will fail.

**Current:**
```sql
CREATE POLICY "Users view own activities" ON public.user_activities FOR SELECT USING (auth.uid() = user_id);
```

**Missing:**
```sql
CREATE POLICY "Users insert own activities" ON public.user_activities FOR INSERT WITH CHECK (auth.uid() = user_id);
```

**Impact:** If any future story requires client-side activity insertion, it will fail silently due to RLS.

---

### 4. Missing RLS INSERT Policy for `user_streaks`

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:300-302`

**Issue:** `user_streaks` has SELECT and UPDATE policies but no INSERT policy. While the `handle_new_user` trigger creates the initial row, if the row doesn't exist for some reason, client code cannot create it.

**Current:**
```sql
CREATE POLICY "Users view own streaks" ON public.user_streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own streaks" ON public.user_streaks FOR UPDATE USING (auth.uid() = user_id);
```

**Missing:**
```sql
CREATE POLICY "Users insert own streaks" ON public.user_streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
```

---

## Medium Issues (Should Consider)

### 5. Counter Column Naming Inconsistency: `today_practice` vs `today_practices`

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:160`

**Issue:** TD-DB-002 documentation uses `today_practices` (plural), but migration uses `today_practice` (singular). Same pattern for `session_practice` vs `session_practices`.

**TD-DB-002 says:**
```sql
today_practices SMALLINT NOT NULL DEFAULT 0,
session_practices INT NOT NULL DEFAULT 0,
```

**Migration has:**
```sql
today_practice SMALLINT DEFAULT 0,
session_practice INT DEFAULT 0,
```

**Impact:** Documentation mismatch, but code is internally consistent.

**Recommendation:** Either update migration to match TD-DB-002, or update TD-DB-002 documentation. Singular form is actually more common in database naming.

---

### 6. TypeScript Screen Types Don't Match TD-DB-001 Exactly

**Location:** `types/screen.ts`

**Issue:** The TypeScript types use a different representation for ordering/matching content than specified in TD-DB-001.

**TD-DB-001 for Ordering:**
```typescript
items: string[];
correct_order: number[];
```

**Implementation uses:**
```typescript
items: OrderItem[];  // { id: string, content: string }
correct_order: string[];  // IDs instead of indices
```

**TD-DB-001 for Matching:**
```typescript
pairs: [number, number][];  // Index tuples
```

**Implementation uses:**
```typescript
pairs: MatchPair[];  // { left_id: string, right_id: string }
```

**Impact:** The implementation is actually **better** (using IDs instead of indices is more robust), but documentation should be updated.

**Recommendation:** Update TD-DB-001 to reflect the improved ID-based approach used in implementation.

---

### 7. Index Naming Inconsistency

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:109`

**Issue:** The index `idx_attempts_user_incorrect` doesn't follow the naming pattern `idx_{table}_{column}`.

**Current:**
```sql
CREATE INDEX idx_attempts_user_incorrect ON public.user_exercise_mistakes(user_id, is_last_correct) WHERE is_last_correct = FALSE;
```

**Expected per naming convention:**
```sql
CREATE INDEX idx_user_exercise_mistakes_user_incorrect ON public.user_exercise_mistakes(...)
```

**Impact:** Minor naming inconsistency, functional code.

---

### 8. `mark_practice_completed` Function Logic Issue

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:204-239`

**Issue:** The function increments `times_completed` on every practice log, but per TD-DB-002, `times_completed` should only increment when the user explicitly "completes" their homework session, not on every practice.

**Current behavior:** Every call increments `times_completed`

**Expected behavior (per TD-DB-002):**
- `total_practice` increments on every practice
- `times_completed` only increments on explicit "complete homework" action

**Impact:** `times_completed` counter will be inflated and lose its intended meaning.

**Recommendation:** Either:
1. Remove `times_completed` increment from `mark_practice_completed`
2. Create separate function `complete_practice_session` for explicit completion

---

### 9. Missing `updated_at` Triggers

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:271`

**Issue:** Comment says "OMITTED: updated_at triggers for brevity, can be added if needed". The `screens` table has `updated_at` column but no trigger to auto-update it.

**Impact:** `screens.updated_at` will always equal `created_at` unless manually updated.

**Recommendation:** Add the standard `updated_at` trigger:
```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_screens_updated_at
  BEFORE UPDATE ON public.screens
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

## Minor Issues (Nice to Have)

### 10. Query Keys Namespace: `practice` vs `homework`

**Location:** `lib/queryKeys.ts:22-27`

**Issue:** The query keys use `practice` namespace but TD-DB-002 documentation uses `homework` terminology throughout.

**Impact:** Naming inconsistency between code and documentation.

**Recommendation:** Decide on one term and use consistently. The migration uses `practice_*` tables so `practice` query keys are correct, but TD-DB-002 should be updated.

---

### 11. Missing `.env.example` File

**Issue:** `.env.local` is correctly in `.gitignore` (untracked), but there's no `.env.example` template file for new developers.

**Recommendation:** Create `.env.example`:
```
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url_here
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

---

### 12. Missing Type Exports for Some Tables

**Location:** `types/practice.ts`

**Issue:** Only `PracticeOption` and `UserPractice` are exported. Missing exports for other tables like:
- `UserStreak`
- `UserActivity`
- `UserCourseProgress`
- `UserLessonProgress`
- etc.

**Recommendation:** Either export all table types from database.ts or create comprehensive type files.

---

### 13. `package.json` Missing Newline at EOF

**Location:** `package.json` (end of file)

**Issue:** The diff shows no newline at end of file (`\ No newline at end of file`).

**Impact:** Some tools/linters complain about missing EOF newline.

---

## Documentation Issues

### 14. db.md vs TD-DB-002 Terminology Conflict

**Issue:** db.md uses `practice_*` naming, TD-DB-002 uses `homework_*` naming. Both are authoritative documents but conflict.

**Recommendation:** Standardize on one terminology. Current implementation follows db.md (`practice_*`), so update TD-DB-002 to match.

---

### 15. db.md `user_exercise_mistakes` Column Description

**Issue:** Column listed as `attempted_count` with type TIMESTAMPTZ and description "When attempt was made". The name should be `attempted_at`.

---

## Security Considerations

### 16. `handle_new_user` Function Uses SECURITY DEFINER

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:196`

**Observation:** The `handle_new_user` function uses `SECURITY DEFINER` which runs with elevated privileges. This is necessary for auth triggers but worth noting for security audits.

**Status:** Acceptable - required for auth.users trigger to work properly.

---

### 17. Content Tables Have Open SELECT Policies

**Location:** `supabase/migrations/20251209182146_initial_schema.sql:282-286`

**Observation:** `sections`, `lessons`, `screens`, `lesson_practice` have `USING (true)` policies allowing any authenticated user to read all content.

**Status:** Acceptable per requirements - content is public/shared.

---

## Positive Observations

1. **Naming Conventions:** Table and column naming consistently follows snake_case
2. **Foreign Keys:** Proper cascading deletes on all foreign keys
3. **Indexes:** Appropriate indexes for common query patterns
4. **Triggers:** Lesson completion trigger correctly handles both INSERT and UPDATE cases
5. **RLS:** Comprehensive RLS policies on user-scoped tables
6. **TypeScript:** Discriminated union types for screen content enable type-safe handling
7. **Query Keys:** Factory pattern implemented correctly
8. **Local Dev:** `.env.local` properly configured for local Supabase

---

## Recommended Actions

### Priority 1 (Must Fix Before Merge)
1. Fix `types/database.ts` debug output (Issue #1)

### Priority 2 (Should Fix Soon)
2. Add missing INSERT policies for `user_activities` and `user_streaks` (Issues #3, #4)
3. Review `mark_practice_completed` function logic (Issue #8)
4. Add `updated_at` trigger for `screens` table (Issue #9)

### Priority 3 (Documentation Updates)
5. Update db.md: `attempted_count` → `attempted_at` (Issue #2)
6. Update TD-DB-002 to match implementation terminology (Issue #14)
7. Update TD-DB-001 screen content schemas to match implementation (Issue #6)

### Priority 4 (Nice to Have)
8. Create `.env.example` template (Issue #11)
9. Add EOF newline to `package.json` (Issue #13)
10. Export additional types from types directory (Issue #12)

---

## Files Reviewed

- `supabase/migrations/20251209182146_initial_schema.sql`
- `types/database.ts`
- `types/screen.ts`
- `types/practice.ts`
- `lib/queryKeys.ts`
- `package.json`
- `.env.local`
- `supabase/config.toml`
- `docs/data/db.md` (for comparison)
- `docs/data/db-tech-decisions.md` (for comparison)
