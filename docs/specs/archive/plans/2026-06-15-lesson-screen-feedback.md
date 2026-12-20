# Lesson Screen Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a flag button to the top-right of regular lesson screens that opens a bottom sheet for reporting a problem (single-select category + optional comment), persisted to a new `screen_feedback` table, gated per-user by `users.can_report`.

**Architecture:** A tiny Zustand store (`useFeedbackSheetStore`) holds the sheet's open state plus the current screen's identity, which `LessonPlayer` keeps in sync from its existing `currentScreenInfo`. The flag button lives in the shared `LessonProgressHeader` (so it appears on every screen) and is hidden on review/retry screens (no `screenContext`) and when `can_report` is false. The sheet is rendered once by `LessonPlayer`, mirroring `ExitConfirmationSheet`. Submission is a plain TanStack Query mutation (consistent with `recordMistake`/`completeLesson`).

**Tech Stack:** Expo / React Native Web, Tamagui, TanStack Query v5, Zustand v4, Supabase (schema-first), react-i18next, Playwright (E2E), Jest (unit).

**Design doc:** `docs/specs/plans/2026-06-15-lesson-screen-feedback-design.md`

**Conventions (from Constitution / project-context):**
- Schema-first DB: edit `supabase/schemas/*.sql`, then generate a migration via `supabase db diff` — never hand-write migrations. (Principle VII)
- E2E tests are the primary strategy and live in `e2e/tests/`. (Principle I)
- Update existing code; keep it DRY. (Principle 0)
- Cross-platform parity: Tamagui / RN primitives only, no web-only CSS. (Principle V)
- Run a single Jest test: `pnpm test:unit -- <path>`.
- Run a single Playwright test: `pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium e2e/tests/<file>`.

---

## File Structure

**New files**
- `src/constants/feedbackCategories.ts` — category list + validation helper.
- `src/constants/__tests__/feedbackCategories.test.ts` — unit tests.
- `src/stores/useFeedbackSheetStore.ts` — sheet open-state + screen context.
- `src/stores/__tests__/useFeedbackSheetStore.test.ts` — unit tests.
- `src/lib/api/feedback.ts` — `reportScreenFeedback` insert.
- `src/hooks/useReportFeedback.ts` — mutation hook.
- `src/components/domain/lesson/sheets/FeedbackReportSheet.tsx` — the sheet.
- `e2e/tests/lesson-feedback.spec.ts` — E2E flow + gating.

**Modified files**
- `supabase/schemas/tables.sql` — `users.can_report` column + `screen_feedback` table + enable RLS.
- `supabase/schemas/rls-policies.sql` — insert policy.
- `supabase/schemas/indexes.sql` — FK/covering indexes.
- `src/types/database.ts` — regenerated after migration.
- `src/hooks/useUserProfile.ts` — select + type `can_report`.
- `src/lib/i18n/en.ts` — `lesson.feedback.*` strings.
- `src/components/domain/lesson/sheets/index.ts` — export the new sheet.
- `src/components/domain/lesson/LessonProgressHeader.tsx` — flag button (gated).
- `src/components/domain/lesson/LessonPlayer.tsx` — sync context + render sheet.

---

## Task 1: Database — `can_report` column + `screen_feedback` table

**Files:**
- Modify: `supabase/schemas/tables.sql`
- Modify: `supabase/schemas/rls-policies.sql`
- Modify: `supabase/schemas/indexes.sql`
- Generated: `supabase/migrations/<timestamp>_screen_feedback.sql`
- Regenerated: `src/types/database.ts`

- [ ] **Step 1: Add `can_report` to the users table**

In `supabase/schemas/tables.sql`, in the `CREATE TABLE public.users (...)` block, add the column after `auth_provider TEXT`:

```sql
    auth_provider TEXT,
    can_report BOOLEAN NOT NULL DEFAULT true
```

(Add a comma after `auth_provider TEXT` — it is currently the last column.)

- [ ] **Step 2: Add the `screen_feedback` table**

In `supabase/schemas/tables.sql`, after the `user_exercise_mistakes` table block (and its `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`), add:

```sql
-- ============================================
-- SCREEN_FEEDBACK (user-reported problems on a lesson screen)
-- ============================================

CREATE TABLE public.screen_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    screen_id UUID NOT NULL REFERENCES public.screens(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    course_id UUID NOT NULL,
    screen_order INTEGER NOT NULL,
    category TEXT NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.screen_feedback ENABLE ROW LEVEL SECURITY;
```

- [ ] **Step 3: Add the RLS insert policy**

In `supabase/schemas/rls-policies.sql`, at the end of the file, add:

```sql
-- ============================================
-- SCREEN_FEEDBACK POLICIES
-- ============================================
-- Users may submit their own feedback. No select/update/delete for
-- regular users — triage happens out-of-band.

CREATE POLICY "Users insert own screen feedback"
ON public.screen_feedback FOR INSERT
WITH CHECK ((select auth.uid()) = user_id);
```

- [ ] **Step 4: Add indexes**

In `supabase/schemas/indexes.sql`, at the end of the file, add:

```sql
-- ============================================
-- SCREEN_FEEDBACK INDEXES
-- ============================================

CREATE INDEX idx_screen_feedback_screen_id ON public.screen_feedback(screen_id);
CREATE INDEX idx_screen_feedback_user_id ON public.screen_feedback(user_id);
CREATE INDEX idx_screen_feedback_lesson_id ON public.screen_feedback(lesson_id);
CREATE INDEX idx_screen_feedback_created_at ON public.screen_feedback(created_at DESC);
```

- [ ] **Step 5: Generate the migration**

Schema-first flow (DB must be stopped before `db diff`):

```bash
supabase stop
supabase db diff -f screen_feedback
```

Expected: a new file `supabase/migrations/<timestamp>_screen_feedback.sql` containing the `can_report` column add, the `screen_feedback` table, its RLS enable + policy, and the four indexes.

- [ ] **Step 6: Review the migration**

Open the generated migration and confirm it contains (and only contains) the intended changes: `ALTER TABLE public.users ADD COLUMN can_report ...`, `CREATE TABLE public.screen_feedback ...`, `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, the `CREATE POLICY`, and the `CREATE INDEX` statements. No unrelated drops.

- [ ] **Step 7: Apply and regenerate types**

```bash
supabase db reset
pnpm db:types
```

Expected: `supabase db reset` applies cleanly. `src/types/database.ts` now contains a `screen_feedback` table type and `can_report: boolean` on the `users` Row/Insert/Update types.

- [ ] **Step 8: Verify types compile**

Run: `pnpm tsc`
Expected: PASS (no type errors).

- [ ] **Step 9: Commit**

```bash
git add supabase/schemas supabase/migrations src/types/database.ts
git commit -m "feat(db): add screen_feedback table and users.can_report flag"
```

---

## Task 2: Feedback categories constant + validation helper

**Files:**
- Create: `src/constants/feedbackCategories.ts`
- Test: `src/constants/__tests__/feedbackCategories.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/constants/__tests__/feedbackCategories.test.ts`:

```ts
import {
  FEEDBACK_CATEGORIES,
  CATEGORY_REQUIRING_COMMENT,
  isFeedbackValid,
} from '../feedbackCategories';

describe('feedbackCategories', () => {
  it('exposes the five categories with stable ids and i18n label keys', () => {
    expect(FEEDBACK_CATEGORIES.map((c) => c.id)).toEqual([
      'confusing',
      'typo',
      'wrong_answer',
      'too_hard',
      'other',
    ]);
    for (const c of FEEDBACK_CATEGORIES) {
      expect(c.labelKey).toMatch(/^lesson\.feedback\.category\./);
    }
  });

  it('is invalid when no category is selected', () => {
    expect(isFeedbackValid(null, '')).toBe(false);
    expect(isFeedbackValid(null, 'some text')).toBe(false);
  });

  it('is valid for a normal category regardless of comment', () => {
    expect(isFeedbackValid('confusing', '')).toBe(true);
    expect(isFeedbackValid('typo', 'optional note')).toBe(true);
  });

  it('requires a non-empty comment when category is "other"', () => {
    expect(CATEGORY_REQUIRING_COMMENT).toBe('other');
    expect(isFeedbackValid('other', '')).toBe(false);
    expect(isFeedbackValid('other', '   ')).toBe(false);
    expect(isFeedbackValid('other', 'it was confusing')).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test:unit -- src/constants/__tests__/feedbackCategories.test.ts`
Expected: FAIL — cannot find module `../feedbackCategories`.

- [ ] **Step 3: Implement the constant**

Create `src/constants/feedbackCategories.ts`:

```ts
/**
 * Categories shown in the lesson screen "Report a problem" sheet.
 *
 * The stored value is the stable `id` (e.g. 'confusing') so labels can change
 * without breaking existing rows. Labels are i18n keys resolved at render time.
 * To change the list, edit this array (and the matching keys in en.ts).
 */
export type FeedbackCategoryId =
  | 'confusing'
  | 'typo'
  | 'wrong_answer'
  | 'too_hard'
  | 'other';

export interface FeedbackCategory {
  id: FeedbackCategoryId;
  labelKey: string;
}

export const FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  { id: 'confusing', labelKey: 'lesson.feedback.category.confusing' },
  { id: 'typo', labelKey: 'lesson.feedback.category.typo' },
  { id: 'wrong_answer', labelKey: 'lesson.feedback.category.wrongAnswer' },
  { id: 'too_hard', labelKey: 'lesson.feedback.category.tooHard' },
  { id: 'other', labelKey: 'lesson.feedback.category.other' },
] as const;

/** Selecting this category requires a comment (otherwise there is no signal). */
export const CATEGORY_REQUIRING_COMMENT: FeedbackCategoryId = 'other';

/**
 * Whether the feedback form is submittable: a category must be chosen, and
 * "other" additionally requires a non-empty comment.
 */
export function isFeedbackValid(
  categoryId: FeedbackCategoryId | null,
  comment: string
): boolean {
  if (!categoryId) return false;
  if (categoryId === CATEGORY_REQUIRING_COMMENT && comment.trim().length === 0) {
    return false;
  }
  return true;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm test:unit -- src/constants/__tests__/feedbackCategories.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/constants/feedbackCategories.ts src/constants/__tests__/feedbackCategories.test.ts
git commit -m "feat(feedback): add feedback categories constant and validation"
```

---

## Task 3: Feedback sheet store

**Files:**
- Create: `src/stores/useFeedbackSheetStore.ts`
- Test: `src/stores/__tests__/useFeedbackSheetStore.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/stores/__tests__/useFeedbackSheetStore.test.ts`:

```ts
import { useFeedbackSheetStore } from '../useFeedbackSheetStore';

const reset = () =>
  useFeedbackSheetStore.setState({ isOpen: false, screenContext: null });

describe('useFeedbackSheetStore', () => {
  beforeEach(reset);

  it('starts closed with no screen context', () => {
    const s = useFeedbackSheetStore.getState();
    expect(s.isOpen).toBe(false);
    expect(s.screenContext).toBeNull();
  });

  it('open() and close() toggle isOpen', () => {
    useFeedbackSheetStore.getState().open();
    expect(useFeedbackSheetStore.getState().isOpen).toBe(true);
    useFeedbackSheetStore.getState().close();
    expect(useFeedbackSheetStore.getState().isOpen).toBe(false);
  });

  it('setScreenContext() stores the current screen identity', () => {
    const ctx = { screenId: 's1', lessonId: 'l1', screenOrder: 3 };
    useFeedbackSheetStore.getState().setScreenContext(ctx);
    expect(useFeedbackSheetStore.getState().screenContext).toEqual(ctx);
    useFeedbackSheetStore.getState().setScreenContext(null);
    expect(useFeedbackSheetStore.getState().screenContext).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test:unit -- src/stores/__tests__/useFeedbackSheetStore.test.ts`
Expected: FAIL — cannot find module `../useFeedbackSheetStore`.

- [ ] **Step 3: Implement the store**

Create `src/stores/useFeedbackSheetStore.ts`:

```ts
import { create } from 'zustand';

/** Identity of the screen the user is currently viewing, for attaching feedback. */
export interface ScreenFeedbackContext {
  screenId: string;
  lessonId: string;
  screenOrder: number;
}

interface FeedbackSheetState {
  /** Whether the "Report a problem" sheet is visible. */
  isOpen: boolean;
  /** Current screen identity (null on review/retry screens — hides the flag). */
  screenContext: ScreenFeedbackContext | null;
  open: () => void;
  close: () => void;
  setScreenContext: (ctx: ScreenFeedbackContext | null) => void;
}

/**
 * Lightweight store for the lesson feedback sheet. LessonPlayer owns the
 * current screen and keeps `screenContext` in sync; the flag button (in the
 * shared header) calls `open()`, and the sheet reads `screenContext` on submit.
 */
export const useFeedbackSheetStore = create<FeedbackSheetState>((set) => ({
  isOpen: false,
  screenContext: null,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  setScreenContext: (screenContext) => set({ screenContext }),
}));
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm test:unit -- src/stores/__tests__/useFeedbackSheetStore.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/stores/useFeedbackSheetStore.ts src/stores/__tests__/useFeedbackSheetStore.test.ts
git commit -m "feat(feedback): add feedback sheet store"
```

---

## Task 4: API + mutation hook for submitting feedback

**Files:**
- Create: `src/lib/api/feedback.ts`
- Create: `src/hooks/useReportFeedback.ts`

This task has no unit test of its own (it is a thin Supabase wrapper, exercised end-to-end in Task 8). Keep it minimal.

- [ ] **Step 1: Implement the API function**

Create `src/lib/api/feedback.ts`:

```ts
import { supabase } from '@/lib/supabase';
import type { FeedbackCategoryId } from '@/constants/feedbackCategories';

export interface ReportScreenFeedbackParams {
  userId: string;
  screenId: string;
  lessonId: string;
  courseId: string;
  screenOrder: number;
  category: FeedbackCategoryId;
  comment?: string;
}

/**
 * Insert a screen feedback report. The comment is normalised to null when
 * blank so empty strings are not stored.
 */
export async function reportScreenFeedback(
  params: ReportScreenFeedbackParams
): Promise<void> {
  const trimmed = params.comment?.trim();
  const { error } = await supabase.from('screen_feedback').insert({
    user_id: params.userId,
    screen_id: params.screenId,
    lesson_id: params.lessonId,
    course_id: params.courseId,
    screen_order: params.screenOrder,
    category: params.category,
    comment: trimmed && trimmed.length > 0 ? trimmed : null,
  });

  if (error) throw error;
}
```

- [ ] **Step 2: Implement the hook**

Create `src/hooks/useReportFeedback.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import {
  reportScreenFeedback,
  type ReportScreenFeedbackParams,
} from '@/lib/api/feedback';

/**
 * Mutation to submit screen feedback. Plain mutation, consistent with
 * useRecordMistake / useCompleteLesson. No cache invalidation — there are no
 * feedback reads.
 */
export function useReportFeedback() {
  return useMutation({
    mutationFn: (params: ReportScreenFeedbackParams) => reportScreenFeedback(params),
  });
}
```

- [ ] **Step 3: Verify types compile**

Run: `pnpm tsc`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/lib/api/feedback.ts src/hooks/useReportFeedback.ts
git commit -m "feat(feedback): add reportScreenFeedback api and useReportFeedback hook"
```

---

## Task 5: i18n strings

**Files:**
- Modify: `src/lib/i18n/en.ts`

- [ ] **Step 1: Add the feedback strings**

In `src/lib/i18n/en.ts`, add these keys inside the `translation` object, after the `dashboard.practice.*` block (before the closing `},`):

```ts
    // Lesson - Screen Feedback ("Report a problem")
    'lesson.feedback.flagA11yLabel': 'Report a problem with this screen',
    'lesson.feedback.title': 'Report a problem',
    'lesson.feedback.subtitle': 'Help us improve this screen. Pick what applies.',
    'lesson.feedback.category.confusing': 'Confusing',
    'lesson.feedback.category.typo': 'Typo / error',
    'lesson.feedback.category.wrongAnswer': 'Wrong answer',
    'lesson.feedback.category.tooHard': 'Too hard',
    'lesson.feedback.category.other': 'Other',
    'lesson.feedback.commentPlaceholder': 'Add details (optional)…',
    'lesson.feedback.submit': 'Send feedback',
    'lesson.feedback.thanks': 'Thanks for your feedback!',
    'lesson.feedback.closeA11yLabel': 'Close feedback',
```

- [ ] **Step 2: Verify types compile**

Run: `pnpm tsc`
Expected: PASS (the `en` object is `as const`; new keys are additive).

- [ ] **Step 3: Commit**

```bash
git add src/lib/i18n/en.ts
git commit -m "feat(feedback): add lesson feedback i18n strings"
```

---

## Task 6: `can_report` on the user profile

**Files:**
- Modify: `src/hooks/useUserProfile.ts`

- [ ] **Step 1: Add `can_report` to the profile type**

In `src/hooks/useUserProfile.ts`, add to the `UserProfile` interface (after `last_notification_at`):

```ts
  last_notification_at: string | null;
  can_report: boolean;
```

- [ ] **Step 2: Add `can_report` to the select list**

In the same file, add `'can_report'` to the `.select([...])` array (e.g. after `'auth_provider'`):

```ts
            'last_login_at',
            'auth_provider',
            'can_report',
```

- [ ] **Step 3: Verify types compile**

Run: `pnpm tsc`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/hooks/useUserProfile.ts
git commit -m "feat(feedback): expose can_report on user profile"
```

---

## Task 7: Feedback sheet component

**Files:**
- Create: `src/components/domain/lesson/sheets/FeedbackReportSheet.tsx`
- Modify: `src/components/domain/lesson/sheets/index.ts`

- [ ] **Step 1: Implement the sheet**

Create `src/components/domain/lesson/sheets/FeedbackReportSheet.tsx`:

```tsx
import { useState } from 'react';
import { Check, X } from '@tamagui/lucide-icons';
import { Button, Stack, Text, TextArea, XStack } from 'tamagui';
import { useTranslation } from 'react-i18next';

import { COURSE_ID } from '@/constants/courses';
import {
  FEEDBACK_CATEGORIES,
  isFeedbackValid,
  type FeedbackCategoryId,
} from '@/constants/feedbackCategories';
import { useReportFeedback } from '@/hooks/useReportFeedback';
import { useAuthStore } from '@/stores/useAuthStore';
import { useFeedbackSheetStore } from '@/stores/useFeedbackSheetStore';

const THANKS_AUTO_CLOSE_MS = 1200;

/**
 * Bottom sheet for reporting a problem with the current lesson screen.
 * Single-select category chips + optional comment ("Other" requires a comment).
 * Rendered once by LessonPlayer when the feedback store is open.
 */
export function FeedbackReportSheet() {
  const { t } = useTranslation();
  const close = useFeedbackSheetStore((s) => s.close);
  const screenContext = useFeedbackSheetStore((s) => s.screenContext);
  const userId = useAuthStore((s) => s.user?.id);
  const { mutate, isPending } = useReportFeedback();

  const [category, setCategory] = useState<FeedbackCategoryId | null>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const valid = isFeedbackValid(category, comment);

  const handleSend = () => {
    if (!valid || !category || !screenContext || !userId) return;
    mutate({
      userId,
      screenId: screenContext.screenId,
      lessonId: screenContext.lessonId,
      courseId: COURSE_ID,
      screenOrder: screenContext.screenOrder,
      category,
      comment,
    });
    // Optimistic, fire-and-forget: show thanks and auto-close.
    setSubmitted(true);
    setTimeout(close, THANKS_AUTO_CLOSE_MS);
  };

  return (
    <>
      {/* Backdrop — tap dismisses */}
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        backgroundColor="rgba(0, 0, 0, 0.4)"
        onPress={close}
        cursor="pointer"
        accessibilityLabel={t('lesson.feedback.closeA11yLabel')}
        data-testid="feedback-sheet-overlay"
      />

      {/* Sheet */}
      <Stack
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        backgroundColor="$surface"
        padding="$5"
        paddingBottom="$6"
        borderTopLeftRadius="$6"
        borderTopRightRadius="$6"
        shadowColor="$textPrimary"
        shadowOpacity={0.15}
        shadowRadius={20}
        shadowOffset={{ width: 0, height: -4 }}
        gap="$3"
        data-testid="feedback-report-sheet">
        {submitted ? (
          <XStack
            gap="$3"
            alignItems="center"
            paddingVertical="$3"
            data-testid="feedback-thanks">
            <Check size={20} color="$success" strokeWidth={2.5} />
            <Text fontFamily="$body" fontSize={15} color="$textPrimary">
              {t('lesson.feedback.thanks')}
            </Text>
          </XStack>
        ) : (
          <>
            {/* Title + close */}
            <XStack alignItems="flex-start" justifyContent="space-between">
              <Text
                fontFamily="$heading"
                fontSize={18}
                fontWeight="600"
                color="$textPrimary"
                data-testid="feedback-sheet-title">
                {t('lesson.feedback.title')}
              </Text>
              <Stack
                width={28}
                height={28}
                alignItems="center"
                justifyContent="center"
                onPress={close}
                cursor="pointer"
                borderRadius="$2"
                hoverStyle={{ backgroundColor: '$background' }}
                pressStyle={{ backgroundColor: '$background' }}
                accessibilityLabel={t('lesson.feedback.closeA11yLabel')}
                accessibilityRole="button"
                data-testid="feedback-close-button">
                <X size={18} color="$textTertiary" />
              </Stack>
            </XStack>

            <Text fontFamily="$body" fontSize={13} color="$textSecondary">
              {t('lesson.feedback.subtitle')}
            </Text>

            {/* Single-select category chips */}
            <XStack flexWrap="wrap" gap="$2">
              {FEEDBACK_CATEGORIES.map((c) => {
                const selected = category === c.id;
                return (
                  <Stack
                    key={c.id}
                    onPress={() => setCategory(c.id)}
                    cursor="pointer"
                    paddingVertical="$2"
                    paddingHorizontal="$3"
                    borderRadius={999}
                    borderWidth={1.5}
                    borderColor={selected ? '$primary' : '$border'}
                    backgroundColor={selected ? '$primaryBg' : '$surface'}
                    accessibilityRole="button"
                    data-testid={`feedback-category-${c.id}`}
                    data-selected={selected ? 'true' : 'false'}>
                    <Text
                      fontFamily="$body"
                      fontSize={13}
                      fontWeight={selected ? '600' : '400'}
                      color={selected ? '$primaryDark' : '$textSecondary'}>
                      {t(c.labelKey)}
                    </Text>
                  </Stack>
                );
              })}
            </XStack>

            {/* Optional comment */}
            <TextArea
              value={comment}
              onChangeText={setComment}
              placeholder={t('lesson.feedback.commentPlaceholder')}
              backgroundColor="$background"
              borderColor="$border"
              color="$textPrimary"
              placeholderTextColor="$textTertiary"
              fontFamily="$body"
              fontSize={14}
              minHeight={72}
              data-testid="feedback-comment-input"
            />

            {/* Send */}
            <Button
              backgroundColor={valid ? '$primary' : '$border'}
              color={valid ? 'white' : '$textTertiary'}
              fontSize={15}
              fontWeight="600"
              fontFamily="$body"
              paddingVertical="$4"
              borderRadius="$3"
              disabled={!valid || isPending}
              onPress={handleSend}
              hoverStyle={{ backgroundColor: valid ? '$primaryDark' : '$border' }}
              pressStyle={{ backgroundColor: valid ? '$primaryDark' : '$border' }}
              data-testid="feedback-send-button">
              {t('lesson.feedback.submit')}
            </Button>
          </>
        )}
      </Stack>
    </>
  );
}
```

- [ ] **Step 2: Export it from the sheets barrel**

In `src/components/domain/lesson/sheets/index.ts`, add:

```ts
export { FeedbackReportSheet } from './FeedbackReportSheet';
```

- [ ] **Step 3: Verify types compile**

Run: `pnpm tsc`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/components/domain/lesson/sheets/FeedbackReportSheet.tsx src/components/domain/lesson/sheets/index.ts
git commit -m "feat(feedback): add FeedbackReportSheet component"
```

---

## Task 8: Flag button in the header + render the sheet

**Files:**
- Modify: `src/components/domain/lesson/LessonProgressHeader.tsx`
- Modify: `src/components/domain/lesson/LessonPlayer.tsx`

- [ ] **Step 1: Add the flag button to the header**

In `src/components/domain/lesson/LessonProgressHeader.tsx`:

Change the icon import line:

```ts
import { Flag, X } from '@tamagui/lucide-icons';
```

Add these imports below the existing imports:

```ts
import { useTranslation } from 'react-i18next';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useFeedbackSheetStore } from '@/stores/useFeedbackSheetStore';
```

Inside the `LessonProgressHeader` function, before the `return`, add:

```ts
  const { t } = useTranslation();
  const { data: profile } = useUserProfile();
  const openFeedback = useFeedbackSheetStore((s) => s.open);
  const isFeedbackOpen = useFeedbackSheetStore((s) => s.isOpen);
  const screenContext = useFeedbackSheetStore((s) => s.screenContext);
  // Flag only on regular screens (screenContext present) for permitted users.
  const canFlag = profile?.can_report === true && screenContext !== null;
```

Replace the spacer:

```tsx
      {/* Spacer for symmetry */}
      <Stack width={32} />
```

with:

```tsx
      {/* Flag button (regular screens only) or spacer for symmetry */}
      {canFlag ? (
        <Stack
          width={32}
          height={32}
          alignItems="center"
          justifyContent="center"
          onPress={openFeedback}
          cursor="pointer"
          borderRadius="$2"
          hoverStyle={{ backgroundColor: '$surface' }}
          pressStyle={{ backgroundColor: '$surface' }}
          accessibilityLabel={t('lesson.feedback.flagA11yLabel')}
          accessibilityRole="button"
          data-testid="lesson-flag-button">
          <Flag size={20} color={isFeedbackOpen ? '$primary' : '$textTertiary'} />
        </Stack>
      ) : (
        <Stack width={32} />
      )}
```

- [ ] **Step 2: Sync screen context and render the sheet in LessonPlayer**

In `src/components/domain/lesson/LessonPlayer.tsx`:

Add the React effect import (change the top import):

```ts
import { useEffect } from 'react';
import { Stack } from 'tamagui';
```

Add these imports below the existing imports:

```ts
import { useAuthStore } from '@/stores/useAuthStore';
import { useFeedbackSheetStore } from '@/stores/useFeedbackSheetStore';
```

Change the sheets import to include the new sheet:

```ts
import { ExitConfirmationSheet, FeedbackReportSheet } from './sheets';
```

Inside the `LessonPlayer` component, after the `useLessonPlayer({ ... })` destructuring call, add:

```ts
  const setFeedbackScreenContext = useFeedbackSheetStore((s) => s.setScreenContext);
  const closeFeedback = useFeedbackSheetStore((s) => s.close);
  const isFeedbackOpen = useFeedbackSheetStore((s) => s.isOpen);

  // Keep the feedback store's screen identity in sync with the visible screen.
  // Null during retry phase and on injected review exercises -> flag hidden.
  useEffect(() => {
    const screen = !isRetryPhase ? (currentScreenInfo?.screen ?? null) : null;
    setFeedbackScreenContext(
      screen
        ? {
            screenId: screen.id,
            lessonId: screen.lesson_id,
            screenOrder: screen.screen_order,
          }
        : null
    );
  }, [currentScreenInfo, isRetryPhase, setFeedbackScreenContext]);

  // Clear feedback state when leaving the lesson.
  useEffect(
    () => () => {
      closeFeedback();
      setFeedbackScreenContext(null);
    },
    [closeFeedback, setFeedbackScreenContext]
  );
```

Then add the sheet render next to the exit sheet, inside the final returned `<Stack ...>` (after the `{showExitSheet && ...}` block):

```tsx
      {/* Feedback report overlay */}
      {isFeedbackOpen && <FeedbackReportSheet />}
```

- [ ] **Step 3: Verify types compile and lint passes**

Run: `pnpm tsc && pnpm lint`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/components/domain/lesson/LessonProgressHeader.tsx src/components/domain/lesson/LessonPlayer.tsx
git commit -m "feat(feedback): wire flag button and feedback sheet into lesson player"
```

---

## Task 9: E2E test — flag flow + gating

**Files:**
- Create: `e2e/tests/lesson-feedback.spec.ts`

Mirrors `e2e/tests/lesson-exit.spec.ts` (route-mock approach, real seeded screens). Uses the same real theory lesson id so the first regular screen renders. Mocks `users` deterministically for `can_report`, and intercepts the `screen_feedback` POST to assert the payload without writing to the DB.

- [ ] **Step 1: Write the test**

Create `e2e/tests/lesson-feedback.spec.ts`:

```ts
import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 1 › Topic 1 (same as lesson-exit spec).
const THEORY_LESSON_ID = 'c5285ab7-e1a6-506a-9e93-a4cc07752b1e';
const SECTION_ID = 'd1664e1a-e545-52ff-9c0c-9742740c1a95';
const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';

const LESSONS = [
  {
    id: THEORY_LESSON_ID,
    section_id: SECTION_ID,
    name: 'When Nothing Means Something',
    description: 'How small, everyday bids shape connection.',
    lesson_order: 1,
  },
];

async function mockLessonApis(page: Page) {
  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: SECTION_ID, section_order: 1, course_id: COURSE_ID }]),
    });
  });
  await page.route('**/rest/v1/lessons**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(LESSONS),
    });
  });
  await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });
  });
  await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });
  });
}

/** Mock the user profile row so can_report is deterministic. */
async function mockProfile(page: Page, canReport: boolean) {
  await page.route('**/rest/v1/users**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      // useUserProfile uses .single() -> expects a single object, not an array.
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ can_report: canReport }),
    });
  });
}

test.describe('Lesson screen feedback', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('flag button is visible and opens the feedback sheet', async ({ page }) => {
    await mockProfile(page, true);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await expect(page.getByTestId('lesson-flag-button')).toBeVisible();
    await page.getByTestId('lesson-flag-button').click();

    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();
    await expect(page.getByTestId('feedback-sheet-title')).toHaveText('Report a problem');
  });

  test('send is gated until a category is chosen, then submits the report', async ({ page }) => {
    await mockProfile(page, true);

    let feedbackBody: Record<string, unknown> | null = null;
    await page.route('**/rest/v1/screen_feedback**', async (route: Route) => {
      feedbackBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });

    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('lesson-flag-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();

    // No category selected yet -> clicking send does nothing.
    await page.getByTestId('feedback-send-button').click();
    expect(feedbackBody).toBeNull();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();

    // Select a category, then send.
    await page.getByTestId('feedback-category-confusing').click();
    await page.getByTestId('feedback-send-button').click();

    // Thank-you shows and the sheet auto-closes.
    await expect(page.getByTestId('feedback-thanks')).toBeVisible();
    await expect(page.getByTestId('feedback-report-sheet')).toHaveCount(0, { timeout: 5000 });

    expect(feedbackBody).not.toBeNull();
    expect(feedbackBody!.category).toBe('confusing');
    expect(feedbackBody!.lesson_id).toBe(THEORY_LESSON_ID);
    expect(typeof feedbackBody!.screen_id).toBe('string');
  });

  test('"Other" requires a comment before send is enabled', async ({ page }) => {
    await mockProfile(page, true);

    let feedbackBody: Record<string, unknown> | null = null;
    await page.route('**/rest/v1/screen_feedback**', async (route: Route) => {
      feedbackBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });

    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('lesson-flag-button').click();
    await page.getByTestId('feedback-category-other').click();

    // Other + empty comment -> send is a no-op.
    await page.getByTestId('feedback-send-button').click();
    expect(feedbackBody).toBeNull();

    // Add a comment -> send works and includes it.
    await page.getByTestId('feedback-comment-input').fill('The wording is unclear');
    await page.getByTestId('feedback-send-button').click();
    await expect(page.getByTestId('feedback-thanks')).toBeVisible();

    expect(feedbackBody).not.toBeNull();
    expect(feedbackBody!.category).toBe('other');
    expect(feedbackBody!.comment).toBe('The wording is unclear');
  });

  test('close button and backdrop both dismiss without submitting', async ({ page }) => {
    await mockProfile(page, true);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Close via the X.
    await page.getByTestId('lesson-flag-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();
    await page.getByTestId('feedback-close-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toHaveCount(0);

    // Close via the backdrop.
    await page.getByTestId('lesson-flag-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();
    await page.getByTestId('feedback-sheet-overlay').click();
    await expect(page.getByTestId('feedback-report-sheet')).toHaveCount(0);
  });

  test('flag button is hidden when can_report is false', async ({ page }) => {
    await mockProfile(page, false);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await expect(page.getByTestId('lesson-flag-button')).toHaveCount(0);
  });
});
```

- [ ] **Step 2: Ensure the local stack is running and seeded**

The E2E suite runs against the local app + Supabase with real seeded content. Make sure the stack is up (`pnpm supa:start`) and the dev server is available per `e2e/playwright.config.ts`. The `.auth/storageState.json` must exist (the suite auto-skips otherwise).

- [ ] **Step 3: Run the feedback E2E**

Run: `pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium e2e/tests/lesson-feedback.spec.ts`
Expected: PASS (5 tests). If they skip, the storage state is missing — generate it the same way the other lesson specs expect.

- [ ] **Step 4: Commit**

```bash
git add e2e/tests/lesson-feedback.spec.ts
git commit -m "test(feedback): e2e for lesson screen feedback flow and gating"
```

---

## Task 10: Full verification

- [ ] **Step 1: Type-check, lint, unit tests**

```bash
pnpm tsc
pnpm lint
pnpm test:unit
```
Expected: all PASS.

- [ ] **Step 2: Run the lesson E2E specs (regression + new)**

```bash
pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium e2e/tests/lesson-exit.spec.ts e2e/tests/lesson-feedback.spec.ts
```
Expected: PASS — confirms the header change did not break the existing exit flow.

- [ ] **Step 3: Manual smoke (optional but recommended)**

Start the app, open a lesson, confirm: flag visible top-right on a regular screen; tapping opens the white sheet with teal Send disabled; selecting a chip enables Send; "Other" needs a comment; submit shows thanks and closes; ✕ and backdrop both dismiss.

---

## Self-Review Notes (addressed)

- **Spec coverage:** flag button (Task 8), gating via `can_report` (Tasks 1, 6, 8; E2E in 9), single-select chips + "Other" rule (Tasks 2, 7, 9), white sheet + teal Send + ✕/backdrop close (Tasks 7, 9), categories constant + i18n (Tasks 2, 5), `screen_feedback` table + RLS + indexes (Task 1), submission hook (Task 4), sheet wiring via store (Tasks 3, 8). All design sections map to a task.
- **Type consistency:** `FeedbackCategoryId`, `ScreenFeedbackContext`, `ReportScreenFeedbackParams`, and the store method names (`open`/`close`/`setScreenContext`) are used identically across tasks.
- **Scope:** flag is intentionally limited to regular screens (review/retry screens have `screenContext === null`), matching the design's NOT-NULL `screen_feedback` columns.
