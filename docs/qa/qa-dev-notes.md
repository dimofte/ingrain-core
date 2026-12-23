# QA Internals — Dev Notes

Two things with very different lifespans live under the QA umbrella. Read this
before removing either.

| | Lifespan |
|---|---|
| **`users.qa_mode`** | **Permanent.** A general-purpose per-user switch for QA affordances, meant to be reused by future ones. Do not remove it when removing the feature below. |
| **Skip-lesson control** | **Disposable.** Built to be deleted in one pass. Everything it touches is listed below. |

---

## Removing the skip-lesson feature

Every line to delete carries this marker:

```bash
grep -rn "REMOVE WITH THE SKIP-LESSON FEATURE" packages apps
```

Five hits, in two files. Delete them and nothing else:

### `packages/app/src/components/domain/lesson/useLessonPlayer.ts`

- The `skipLesson` entry in the `UseLessonPlayerResult` interface.
- The `skipLesson` `useCallback`.
- `skipLesson` in the returned object (no marker — it is one word in a list;
  TypeScript will flag it once the interface entry is gone).

### `packages/app/src/components/domain/lesson/LessonPlayer.tsx`

- The `useUserProfile` import.
- `FastForward` from the `@tamagui/lucide-icons` import (leave the other icons).
- The `profile` / `canSkip` lines.
- The overlay `<Stack>` block.
- `skipLesson` in the `useLessonPlayer` destructuring (no marker; TypeScript
  will flag it).

### `example/app/e2e/tests/qa-skip-lesson.spec.ts`

Delete the file.

### Do **not** touch

- **`users.qa_mode`** — the column, its migration, the `UserProfile` field, and
  the `'qa_mode'` select entry in `useUserProfile`. All stay.
- **`packages/app/src/components/ui/BottomSheet.tsx`'s `zIndex={20}`** — added alongside this
  feature but correct on its own: sheets are absolutely positioned on the same
  bottom edge as other overlays and should always win. Keep it.
- **`docs/qa/qa-setup.md`** — drop only the sentence on the skip-lesson button; the
  flag and script sections outlive the feature.

After removal: `pnpm typecheck && pnpm build:web` and re-run the lesson E2E specs.

---

## How it works, briefly

The Check/Continue button is duplicated across the five screen components
(`InformationScreen`, `MCQScreen`, `MultiSelectScreen`, `MatchingScreen`,
`OrderingScreen`), but they share a footer geometry — outer container
`padding="$5"`, button `paddingVertical="$4"` pinned to the bottom of the flex
column. So the control is **one** absolutely-positioned overlay in
`LessonPlayer` at `bottom={78} right={20}`, not five copies (Constitution §0).

`skipLesson` fills `screenResults` with `'correct'`, drops the retry queue, and
calls the existing `finishLesson()` — so completion goes through the normal
API call, offline queue, quest unlock, and completion sheet. Nothing about the completion path is special-cased for QA.

**If the placement ever breaks** (a screen changes its footer, or the
`InformationScreen` hint text starts colliding), the fallback is to move the
control into `LessonProgressHeader`, next to the header slot — same
gating, no dependence on footer geometry.

---

**For admins:** [`qa-setup.md`](qa-setup.md) — flipping the flag and running the
progress scripts.
