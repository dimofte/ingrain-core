# Lesson Integration — Final Code Review (Epic 3)

**Commits Reviewed**: `185a4bc` ("implement the lessons") + `2bcfc02` ("fix tests")
**Reviewer**: Consolidated Adversarial Review
**Date**: 2025-12-31

---

## Review Context

Two prior code reviews (`code-review-1.md` and `code-review-2.md`) were conducted against commit `185a4bc`. A follow-up commit `2bcfc02` fixed several E2E test issues. This final review consolidates findings, validates which issues remain, and provides a clear action list.

### Prior Review Assessment

| Review | Claimed Issues | Valid | Fixed in 2bcfc02 | Remaining |
|--------|---------------|-------|------------------|-----------|
| code-review-1.md | 2H, 4M, 4L | Mixed | 0 | See below |
| code-review-2.md | 9H, 6M, 3L | Mixed | Partial | See below |

**Notable discrepancies in prior reviews:**
- Review 2 claimed "E2E tests do not match seed and will fail" — this was accurate but **fixed in 2bcfc02**
- Review 2 claimed "state updates during render" — the `onComplete` calls in `default`/`catch` cases are **valid** (they return `null` after the call, the component doesn't render anything)
- Review 2 claimed missing File List in tasks.md is a "discrepancy" — this is a process issue, not a code bug
- Both reviews flagged accessibility labels — valid issue but severity overstated

---

## 🔴 CRITICAL / HIGH ISSUES (Must Fix Before Merge)

### H-001: MCQ Feedback Does Not Show Selected Option's Feedback (FR-025 Violation)

**Status**: STILL BROKEN
**Severity**: HIGH
**Files**: [LessonPlayer.tsx:287-291](components/domain/lesson/LessonPlayer.tsx#L287-L291)

**Requirement**: FR-025 states: "MCQ single: On incorrect answer, show the selected option's `feedback`."

**Current Implementation**:
```typescript
function getIncorrectFeedback(content: MCQSingleContent): string {
  // Find the first incorrect option with feedback as a fallback
  const incorrectWithFeedback = content.options.find((opt) => !opt.isCorrect && opt.feedback);
  return incorrectWithFeedback?.feedback ?? 'Try again!';
}
```

This always returns the **first** incorrect option's feedback, not the **selected** option's. The seed has multiple incorrect options with different feedback (e.g., `supabase/seed.sql:144-146`).

**Fix**: Pass `selectedOptionId` to `getIncorrectFeedback` and look up `options.find(o => o.id === selectedId)?.feedback`.

---

### H-002: OrderingScreen Uses Web-Only CSS (Constitution Principle V Violation)

**Status**: STILL BROKEN
**Severity**: HIGH
**Files**: [OrderingScreen.tsx:139-143](components/domain/lesson/OrderingScreen.tsx#L139-L143)

**Requirement**: Constitution Principle V: "ALL visual elements MUST look the same in web and mobile builds."

**Current Implementation**:
```typescript
style={{
  backgroundImage:
    'repeating-linear-gradient(transparent, transparent 26px, #d4e4ed 26px, #d4e4ed 27px)',
  backgroundPosition: '0 14px',
}}
```

This is web-only CSS. On iOS/Android, the notebook ruled-lines will **not render**.

**Fix Options**:
1. Replace with absolute-positioned horizontal `<Stack>` elements for each line
2. Use an SVG background that works cross-platform
3. Remove the ruled-line decoration entirely (simplest)

---

### H-003: Empty Screen Edge Case Has No X Icon

**Status**: STILL BROKEN
**Severity**: HIGH
**Files**: [LessonPlayer.tsx:137-148](components/domain/lesson/LessonPlayer.tsx#L137-L148)

**Problem**: The zero-screens edge case (T011a) shows a close button but the button has **no X icon** — it's an empty `Stack`:

```tsx
<Stack
  width={32}
  height={32}
  alignItems="center"
  justifyContent="center"
  onPress={handleLeave}
  // ... no children! Empty button.
/>
```

**Fix**: Import `X` from `@tamagui/lucide-icons` and add `<X size={20} color="$textTertiary" />` inside the Stack.

---

### H-004: 16MB Generated Artifact Committed to Git

**Status**: STILL PRESENT
**Severity**: HIGH
**Files**: `.tamagui/tamagui.config.json` (16,684,524 bytes)

**Problem**: This is a generated file that should not be version-controlled. It creates:
- Massive diff noise on every regeneration
- Repository bloat (16MB per historical version)
- Review-hostile changes

**Fix**:
1. Add `.tamagui/` to `.gitignore`
2. Remove from git: `git rm --cached .tamagui/tamagui.config.json`

---

## 🟡 MEDIUM ISSUES (Should Fix)

### M-001: Prettier Formatting Issue in InformationScreen.tsx

**Status**: STILL PRESENT
**Severity**: MEDIUM
**Files**: [InformationScreen.tsx](components/domain/lesson/InformationScreen.tsx)

**Problem**: `pnpm prettier --check` fails:
```
[warn] components/domain/lesson/InformationScreen.tsx
[warn] Code style issues found in the above file.
```

**Fix**: Run `pnpm prettier --write components/domain/lesson/InformationScreen.tsx`

---

### M-002: Optional Title Rendered as Empty String (FR-002)

**Status**: STILL BROKEN
**Severity**: MEDIUM
**Files**: [LessonPlayer.tsx:210](components/domain/lesson/LessonPlayer.tsx#L210), [InformationScreen.tsx:6](components/domain/lesson/InformationScreen.tsx#L6)

**Requirement**: FR-002: "`title?: string` (some screens have no title)"

**Current Implementation**:
```typescript
// LessonPlayer.tsx
title={content.title ?? ''}

// InformationScreen.tsx
interface InformationScreenProps {
  title: string;  // Required, not optional
```

This passes an empty string to a required prop, rendering a title `<Text>` element with no content (layout jank).

**Fix**:
1. Make `title` optional in `InformationScreenProps`: `title?: string`
2. Conditionally render title: `{title && <Text ...>{title}</Text>}`

---

### M-003: Missing Accessibility Labels on Interactive Elements

**Status**: STILL PRESENT
**Severity**: MEDIUM
**Files**: Multiple screen components

**Requirement**: `docs/project-context.md` → "All interactive elements need `accessibilityLabel`"

**Elements missing labels**:
- `MCQScreen`: Options, check button
- `MultiSelectScreen`: Options, check button
- `OrderingScreen`: Phrases, check button
- `MatchingScreen`: Match items
- `LessonProgressHeader`: Close button

Only `ExitConfirmationSheet` overlay and `InformationScreen` tap area have proper labels.

**Fix**: Add `accessibilityLabel` to all `Pressable`, `Button`, and interactive `Stack` elements.

---

### M-004: Lesson Components Not Re-Exported from Domain Index

**Status**: STILL PRESENT
**Severity**: MEDIUM
**Files**: [components/domain/index.ts](components/domain/index.ts)

**Problem**: The `components/domain/lesson/index.ts` barrel exists but isn't re-exported from `components/domain/index.ts`. Per project patterns, import should work as:
```typescript
import { LessonPlayer } from '@/components/domain';
```

**Current workaround**:
```typescript
import { LessonPlayer } from '@/components/domain/lesson/LessonPlayer';
```

**Note**: May be intentional since lesson components are only used in one route. Consider documenting or adding the re-export.

---

### M-005: Red Dot Token Mismatch with Spec

**Status**: DISCREPANCY
**Severity**: MEDIUM
**Files**: [LessonProgressHeader.tsx:30](components/domain/lesson/LessonProgressHeader.tsx#L30)

**Spec says**: `$accentLight` (FR-010, tasks.md, spec.md)
**Implementation uses**: `$accentSoft`

The color value works (`rgb(238, 138, 115)`) but the token name doesn't match spec. This may cause confusion if tokens are refactored.

**Fix**: Either update implementation to use `$accentLight` or update spec/tasks to document `$accentSoft`.

---

### M-006: Demo Routes Still Present

**Status**: PRESENT
**Severity**: MEDIUM
**Files**: `app/screen/1.tsx` through `app/screen/5.tsx`

**Problem**: These appear to be demo/scaffolding routes unrelated to the spec. They bloat routing, may confuse test coverage analysis, and should be cleaned up.

**Fix**: Remove if not needed, or move to a `__dev__` folder.

---

## 🟢 LOW ISSUES (Nice to Fix)

### L-001: Hardcoded RGB Values in E2E Tests

**Status**: PRESENT
**Severity**: LOW
**Files**: `e2e/tests/lesson-theory.spec.ts`, `e2e/tests/lesson-practice.spec.ts`

**Problem**: Tests assert exact RGB values that will break if theme colors change:
```typescript
await expect(firstDot).toHaveCSS('background-color', 'rgb(163, 184, 153)');
```

**Suggestion**: Extract to test constants or add comments documenting color source.

---

### L-002: Magic Number for Matching Error Flash Duration

**Status**: PRESENT
**Severity**: LOW
**Files**: [MatchingScreen.tsx:61](components/domain/lesson/MatchingScreen.tsx#L61)

**Problem**: The 900ms duration is a magic number:
```typescript
setTimeout(() => { setErrorItems(new Set()); }, 900);
```

**Suggestion**: Extract to constant: `const ERROR_FLASH_DURATION_MS = 900; // Per FR-028a`

---

### L-003: Requirements Checklist Not Updated

**Status**: PRESENT
**Severity**: LOW
**Files**: `specs/lesson-integration/checklists/requirements.md`

**Problem**: All checkboxes remain `- [ ]` even though features are implemented. Should be marked `- [x]` for completed items.

---

### L-004: Unused Type Guard Functions

**Status**: PRESENT
**Severity**: LOW
**Files**: [types/screen.ts:48-87](types/screen.ts#L48-L87)

**Problem**: Type guards (`isInfoScreen`, `isMCQSingleScreen`, etc.) are exported but not used. The codebase uses `switch` on `screen.screen_type` instead.

**Suggestion**: Remove if not needed for external consumers, or document intended use.

---

## ✅ Issues Fixed in 2bcfc02 (No Longer Valid)

The following issues from prior reviews were **fixed** in commit `2bcfc02`:

1. **E2E tests don't match seed** — Fixed: option IDs, phrase IDs, matching IDs, color values, screen navigation counts all corrected
2. **InformationScreen click handling** — Fixed: replaced React Native `Pressable` with Tamagui `YStack` with `onPress`
3. **ExitConfirmationSheet overlay click** — Fixed: replaced `Pressable` with Tamagui `Stack`
4. **useFocusEffect resetting state on mount** — Fixed: added `hasInitialized` ref to skip reset on initial mount
5. **START button test with no screens** — Fixed: added mock screens API for lesson 303

---

## ❌ Issues from Prior Reviews That Were Invalid

1. **"State updates during render"** (Review 2, Issue 2) — The `default` case in `renderScreen()` calls `onComplete()` then returns `null`. This is a callback invocation, not a render-time state update. The component unmounts immediately. This is acceptable React behavior.

2. **"Lesson content must use get-section-bundle"** (Review 2, Issue 7) — The `project-context.md` line exists but appears to be aspirational. No `get-section-bundle` Edge Function exists in the codebase. Direct PostgREST is the current pattern.

3. **"Exit sheet not a real Tamagui Sheet"** (Review 2, M-002) — Using absolute-positioned Stack is simpler and works. The Tamagui Sheet component adds complexity without clear benefit for this use case.

---

## Summary

| Severity | Count | Status |
|----------|-------|--------|
| High/Critical | 4 | MUST FIX |
| Medium | 6 | SHOULD FIX |
| Low | 4 | NICE TO FIX |

**Blockers for Merge**:
- H-001: MCQ feedback (FR-025 violation)
- H-002: Web-only CSS (Constitution violation)
- H-003: Empty close button (UX bug)
- H-004: 16MB file in git (repo hygiene)

**Review Status**: 🔴 NEEDS FIXES

---

## Recommended Fix Order

1. **Quick wins** (< 5 min each):
   - H-003: Add X icon to empty screen close button
   - H-004: Add `.tamagui/` to `.gitignore` and remove from git
   - M-001: Run Prettier on InformationScreen.tsx

2. **Medium effort** (15-30 min each):
   - H-001: Fix MCQ feedback to use selected option
   - M-002: Make title optional in InformationScreen
   - M-005: Reconcile token name ($accentSoft vs $accentLight)

3. **Larger effort** (30+ min):
   - H-002: Replace web-only CSS in OrderingScreen
   - M-003: Add accessibility labels to all components

---

## Verification Commands

```bash
# Fix Prettier
pnpm prettier --write components/domain/lesson/InformationScreen.tsx

# Verify TypeScript
pnpm tsc --noEmit

# Run all E2E tests
pnpm test

# Lint
pnpm lint

# Check for 16MB file
ls -la .tamagui/
```
