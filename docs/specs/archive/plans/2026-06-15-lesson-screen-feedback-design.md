# Lesson Screen Feedback — Design

**Date:** 2026-06-15
**Status:** Design approved; ready for implementation plan
**Author:** Brainstorming session (superpowers)

## Summary

Add a **flag button** to the top-right of lesson screens. Tapping it opens a
bottom sheet where the user reports a problem with the current screen by picking
a single category and optionally adding a comment — Duolingo-style. Feedback is
written to a new `screen_feedback` table, offline-first. The button is gated
behind a per-user boolean (`users.can_report`, default `true`) so it can later
be limited to a subset of users without a code change.

## Goals

- Let users flag a problem on **any** lesson screen type (info, MCQ, matching,
  ordering, etc.) from a consistent location.
- Capture **structured** feedback (a category) plus optional free text, attached
  to the exact screen.
- Work **offline** — submissions queue and sync like lesson completion.
- Be **gateable** per user, defaulting to on for now.

## Non-Goals

- No admin/review UI for reading feedback (data lands in the table; triage is
  out of scope here).
- No editing/deleting submitted feedback.
- No per-locale category management in the DB (categories are code constants;
  see Categories below).
- No roles/permissions system — gating is a single boolean, not RBAC.

## User Flow

1. On a lesson screen, the user sees a **flag (outline) icon** in the top-right
   of the header (mirroring the close `✕` on the left).
2. Tapping it opens the **Report a problem** bottom sheet; the flag turns the
   primary teal while the sheet is open.
3. The user picks **one** category chip. Optionally types a comment.
   - Picking **"Other"** requires a comment (no signal otherwise).
4. **Send feedback** (primary button) is disabled until the form is valid.
5. On submit: the row is written (optimistically/offline-queued), a brief
   thank-you state shows, then the sheet auto-closes.
6. The user can dismiss at any time via the **✕** in the sheet corner or by
   tapping the dimmed backdrop. No Cancel button.

## UI Design

Adapts the existing bottom-sheet pattern
(`src/components/domain/lesson/sheets/ExitConfirmationSheet.tsx`) and the warm
"blend" theme.

**Flag button** — in `LessonProgressHeader`
(`src/components/domain/lesson/LessonProgressHeader.tsx:87`), replacing the
right-hand spacer. Because the header is rendered by every screen component, the
button appears on all screen types from a single insertion point.

- Icon: `Flag` (outline) from `@tamagui/lucide-icons`, `size={20}`.
- Idle color `$textTertiary`; `$primary` while the sheet is open.
- 32×32 tap target, `borderRadius="$2"`, hover/press `$surface` — identical to
  the close button, for visual symmetry.
- When gated off (`can_report !== true`), render the original empty
  `<Stack width={32} />` spacer so the header layout is unchanged.

**Feedback sheet** — new
`src/components/domain/lesson/sheets/FeedbackReportSheet.tsx`.

- Dimmed backdrop `rgba(0,0,0,0.4)`, `onPress` = close (same as exit sheet).
- Sheet: `position="absolute" bottom/left/right=0`, `backgroundColor="$surface"`
  (white), `borderTopLeftRadius/RightRadius="$6"`, the shared shadow props.
- Header row: title **"Report a problem"** (`$heading`, `fontSize={18}`,
  `fontWeight="600"`, `$textPrimary`) + a `✕` close button (`X` icon,
  `$textTertiary`) top-right.
- Subtitle: helper text in `$textSecondary`.
- **Single-select category chips** (wrap): unselected = `$surface` bg +
  `$border` border + `$textSecondary`; selected = `$primaryBg` bg +
  `$primary` border + `$primaryDark` text, `fontWeight="600"`.
- **Comment**: Tamagui `TextArea`, `$background` bg, `$border` border,
  placeholder in `$textTertiary`. Optional, except required for "Other".
- **Send feedback** button: `$primary`, white text, `hover/press $primaryDark`
  (matches exit sheet's primary button). Disabled state uses `$border` bg +
  `$textTertiary` text until valid.
- **Thank-you state**: after a successful submit, swap the body for a short
  confirmation (reuse `Check` icon + `$success`) and auto-close after a beat.

All elements use Tamagui primitives / RN style props only — no web-only CSS —
per Constitution V (cross-platform parity) and use the existing tokens.

## Categories

A single source-of-truth constant + i18n labels (chosen over a DB table:
the list is small and stable, "Other + comment" absorbs the unanticipated, and
the stored value is a stable id so labels can change freely).

```ts
// src/constants/feedbackCategories.ts
export const FEEDBACK_CATEGORIES = [
  { id: 'confusing',    labelKey: 'lesson.feedback.category.confusing' },
  { id: 'typo',         labelKey: 'lesson.feedback.category.typo' },
  { id: 'wrong_answer', labelKey: 'lesson.feedback.category.wrongAnswer' },
  { id: 'too_hard',     labelKey: 'lesson.feedback.category.tooHard' },
  { id: 'other',        labelKey: 'lesson.feedback.category.other' },
] as const;

export type FeedbackCategoryId = (typeof FEEDBACK_CATEGORIES)[number]['id'];
```

- Stored value = the stable `id` (e.g. `'confusing'`). Changing a label is an
  `en.ts` edit; adding/removing a category is a one-array edit (ships with the
  app). Migration path to a DB table later is clean because we persist ids.

## Sheet Wiring

The flag button lives deep inside each screen's header, but the sheet must be
rendered once at the lesson container level and know the **current screen
identity**. To avoid threading an `onFlagPress` prop through `screenRenderers`
into every screen component, use a tiny dedicated store that holds both the
open state and the current screen's identity:

```ts
// src/stores/useFeedbackSheetStore.ts
interface ScreenFeedbackContext {
  screenId: string;
  lessonId: string;
  screenOrder: number;
}
interface FeedbackSheetState {
  isOpen: boolean;
  screenContext: ScreenFeedbackContext | null;
  open: () => void;
  close: () => void;
  setScreenContext: (ctx: ScreenFeedbackContext | null) => void;
}
```

- `LessonPlayer` (`src/components/domain/lesson/LessonPlayer.tsx`) is the single
  source of the current screen. An effect keeps `screenContext` in sync from its
  existing `currentScreenInfo` (`screen.id`/`lesson_id`/`screen_order`).
- `LessonProgressHeader`'s flag button reads `screenContext` + `open()` from the
  store; it calls `open()` on press.
- `LessonPlayer` renders `<FeedbackReportSheet>` once when `isOpen`, the same way
  it conditionally renders the exit sheet. The sheet reads `screenContext` and
  the auth `userId` itself, plus the `COURSE_ID` constant.
- On unmount, `LessonPlayer` clears the store (`close()` +
  `setScreenContext(null)`) so a half-open sheet doesn't leak across lessons.

### Scope: regular screens only

The flag is shown **only on regular lesson screens** — not on injected
cross-lesson review exercises or same-lesson retry repeats. Those reference
screens whose `lesson_id`/`screen_order` aren't directly available at that point
(`currentScreenInfo.screen` is `null` during reviews, and `RetryQueueItem`
carries only `screenId`), and they're repeats of already-seen content. The
header hides the flag whenever `screenContext` is `null`, which is exactly the
review/retry case — so this falls out of the wiring above for free.

## Gating

No roles system exists today; gating is a single server-controlled boolean.

- New column **`users.can_report BOOLEAN NOT NULL DEFAULT true`**.
- Read via the existing `useUserProfile` hook
  (`src/hooks/useUserProfile.ts`): add `can_report` to its `select` list and
  return type.
- The flag button renders only when `profile?.can_report === true`. Default
  `true` means everyone sees it now; flip specific users off in the Supabase
  dashboard later. (A typed boolean was chosen over a `jsonb` flag map for
  end-to-end type safety; future flags are one-line column adds.)

**Why server-side, not the settings store:** theme preference lives client-side
in `useSettingsStore` because it's a per-device user choice. A feature gate is
the opposite — admin-controlled and remote — so it must live on the `users`
row, not in local storage the user controls.

## Data Model

New table, added to `supabase/schemas/tables.sql` (Constitution VII —
schema-first; migration is generated via `supabase db diff`, never hand-written).

```
screen_feedback
  id           uuid pk default gen_random_uuid()
  user_id      uuid not null references public.users(id) on delete cascade
  screen_id    uuid not null references public.screens(id) on delete cascade
  lesson_id    uuid not null references public.lessons(id) on delete cascade
  course_id    uuid not null            -- denormalized for easy filtering
  screen_order integer not null
  category     text not null            -- stable id from FEEDBACK_CATEGORIES
  comment      text                     -- nullable; required when category='other' (enforced app-side)
  created_at   timestamptz not null default now()
```

- **RLS** (`supabase/schemas/rls-policies.sql`): authenticated users may
  `INSERT` rows where `user_id = auth.uid()`; no select/update/delete for
  regular users (triage happens out-of-band).
- **Indexes** (`supabase/schemas/indexes.sql`): on `screen_id` and `created_at`
  for later analysis.
- `can_report` column also added to the `users` table definition in
  `tables.sql`.
- Regenerate `src/types/database.ts` after the migration.

## Submission

Mirror the existing write pattern (`recordMistake`, `completeLesson`) — a plain
TanStack Query mutation. **Note:** this codebase does *not* implement a
persisted offline mutation queue; reads are offline-first via the persisted
query cache, but writes (mistakes, lesson completion) are plain mutations. To
stay DRY and consistent (Constitution 0), feedback submission uses the same
plain-mutation approach rather than introducing a one-off queue.

- `src/lib/api/feedback.ts` → `reportScreenFeedback(input)` doing
  `supabase.from('screen_feedback').insert(...)`.
- `src/hooks/useReportFeedback.ts` → a `useMutation`. No cache invalidation
  (there are no feedback reads), so no `queryKeys` entry is needed (YAGNI —
  Constitution II governs query *keys*, and we add no queries).
- **Fire-and-forget UX:** on submit the UI optimistically shows a thank-you
  state and auto-closes; the insert runs in the background. A failure is not
  surfaced (low-stakes feedback) — matching the non-blocking feel of the
  existing mistake/completion writes.

## i18n

Add under `lesson.feedback.*` in `src/lib/i18n/en.ts`:

- `lesson.feedback.flagA11yLabel` — accessibility label for the flag button.
- `lesson.feedback.title` — "Report a problem".
- `lesson.feedback.subtitle` — helper line.
- `lesson.feedback.category.confusing|typo|wrongAnswer|tooHard|other`.
- `lesson.feedback.commentPlaceholder`, `commentRequiredForOther`.
- `lesson.feedback.submit` — "Send feedback".
- `lesson.feedback.thanks` — confirmation text.
- `lesson.feedback.closeA11yLabel`.

## Testing (Constitution I — E2E first)

E2E in `e2e/tests/`:

- Flag button visible in the lesson header when `can_report` is true; opens the
  sheet.
- Send disabled until a category is selected; "Other" requires a comment.
- Submitting writes a `screen_feedback` row with the correct
  `screen_id`/`category` and closes the sheet.
- Backdrop tap and `✕` both dismiss without submitting.
- Button hidden when `can_report` is false (seed a gated user).

Unit/component tests for: category constant integrity, the sheet's
enable/validation logic, and `useReportFeedback` offline-queue behavior.

## Affected / New Files

**New**

- `src/components/domain/lesson/sheets/FeedbackReportSheet.tsx`
- `src/constants/feedbackCategories.ts`
- `src/stores/useFeedbackSheetStore.ts`
- `src/lib/api/feedback.ts`
- `src/hooks/useReportFeedback.ts`
- `e2e/tests/lesson-feedback.spec.ts`

**Modified**

- `supabase/schemas/tables.sql` (`screen_feedback` + `users.can_report`)
- `supabase/schemas/rls-policies.sql`, `supabase/schemas/indexes.sql`
- `src/components/domain/lesson/LessonProgressHeader.tsx` (flag button + gating)
- `src/components/domain/lesson/LessonPlayer.tsx` (render the sheet)
- `src/components/domain/lesson/sheets/index.ts` (export)
- `src/hooks/useUserProfile.ts` (`can_report`)
- `src/lib/i18n/en.ts`
- `src/types/database.ts` (regenerated)

## Open Questions / Decisions Settled

- Close UX: ✕ + tap-outside, **no Cancel button**. ✅
- Selection: **single-select** chips. ✅
- Categories: **TS constant + i18n**. ✅
- Gating: typed boolean **`users.can_report`**, default **true**. ✅
- Storage: **new `screen_feedback` table**. ✅
