# Quickstart: Lesson Integration

## Prerequisites

- Local Supabase running (`pnpm supabase start`)
- Existing seed data for course/section structure
- Node modules installed (`pnpm install`)

## Implementation Order

### Phase 1: Type Definitions & Data Layer

1. **Create screen content types**
   ```bash
   # Copy contracts to types folder
   cp specs/lesson-integration/contracts/screen-content.ts types/screen-content.ts
   ```

2. **Add query keys for screens**
   ```typescript
   // lib/queryKeys.ts - add to existing factory
   screens: {
     all: ['screens'] as const,
     list: (lessonId: string) => [...queryKeys.screens.all, 'list', lessonId] as const,
   },
   ```

3. **Create API function**
   ```typescript
   // lib/api/lessons.ts - add
   export async function fetchScreensForLesson(lessonId: string) {
     const { data, error } = await supabase
       .from('screens')
       .select('*')
       .eq('lesson_id', lessonId)
       .order('screen_order');
     if (error) throw error;
     return data;
   }
   ```

4. **Create useLessonScreens hook**
   ```typescript
   // hooks/useLessonScreens.ts
   export function useLessonScreens(lessonId: string) {
     return useQuery({
       queryKey: queryKeys.screens.list(lessonId),
       queryFn: () => fetchScreensForLesson(lessonId),
       enabled: !!lessonId,
       staleTime: Infinity,
     });
   }
   ```

### Phase 2: UI Components

1. **Update LessonProgressHeader**
   - Add `screenResults` prop
   - Add red color for incorrect (`$accentSoft`)
   - Map results to dot colors

2. **Create ExitConfirmationSheet**
   - Tamagui Sheet component
   - "Quit lesson?" title
   - "Continue learning" primary button
   - "Leave" ghost-danger button
   - Overlay tap dismisses

3. **Update InformationScreen**
   - Handle optional `title` prop
   - Conditionally render title

4. **Update MCQScreen**
   - Use per-option feedback
   - Show option's `feedback` on incorrect
   - Show `correctFeedback` on correct

5. **Update MultiSelectScreen**
   - Collect all feedback for mistakes
   - Stack feedback in FeedbackSheet

6. **Create LessonPlayer**
   - Orchestrates screen array
   - Manages `currentIndex` and `screenResults`
   - Renders correct screen component based on `screen_type`
   - Handles navigation and exit confirmation

### Phase 3: Route Integration

1. **Update app/(tabs)/lessons/[id].tsx**
   - Import `LessonPlayer` and `useLessonScreens`
   - Fetch screens on mount
   - Render LessonPlayer with screens data
   - Handle loading/error states

### Phase 4: Seed Data

1. **Create seed file**
   ```bash
   touch supabase/seed.sql
   ```

2. **Add theory lesson (20 screens)**
   - 4 info → 1 MCQ (Loop 1)
   - 4 info → 1 MCQ (Loop 2)
   - 4 info → 1 MCQ (Loop 3)
   - 3 info → 1 MCQ (Loop 4)
   - 1 info (Key Insight)

3. **Add practice lesson (8 exercises)**
   - 3 MCQ single
   - 2 MCQ multi
   - 2 ordering
   - 1 matching

4. **Run seed**
   ```bash
   pnpm supabase db seed
   ```

### Phase 5: E2E Tests

1. **Create lesson-theory.spec.ts**
   - Navigate to theory lesson
   - Complete all screens
   - Verify progress dots turn green
   - Verify return to lesson list

2. **Create lesson-practice.spec.ts**
   - Navigate to practice lesson
   - Answer some correctly, some incorrectly
   - Verify green/red dots
   - Test exit confirmation flow

## Verification

```bash
# Type check
pnpm tsc

# Lint
pnpm lint

# Run E2E
pnpm test:e2e

# Manual testing
pnpm web
# Navigate to lesson list → tap lesson → complete flow
```

## Key Files to Touch

| File | Action | Purpose |
|------|--------|---------|
| `types/screen-content.ts` | CREATE | JSONB content types |
| `lib/queryKeys.ts` | UPDATE | Add screens keys |
| `lib/api/lessons.ts` | UPDATE | Add fetchScreensForLesson |
| `hooks/useLessonScreens.ts` | CREATE | Data fetching hook |
| `components/domain/lesson/LessonProgressHeader.tsx` | UPDATE | Red dot support |
| `components/domain/lesson/ExitConfirmationSheet.tsx` | CREATE | Exit bottom sheet |
| `components/domain/lesson/InformationScreen.tsx` | UPDATE | Optional title |
| `components/domain/lesson/MCQScreen.tsx` | UPDATE | Per-option feedback |
| `components/domain/lesson/MultiSelectScreen.tsx` | UPDATE | Stacked feedback |
| `components/domain/lesson/LessonPlayer.tsx` | CREATE | Main orchestrator |
| `app/(tabs)/lessons/[id].tsx` | UPDATE | Wire up LessonPlayer |
| `supabase/seed.sql` | CREATE | Lesson seed data |
| `e2e/tests/lesson-theory.spec.ts` | CREATE | Theory E2E test |
| `e2e/tests/lesson-practice.spec.ts` | CREATE | Practice E2E test |

## Common Pitfalls

1. **Forgetting staleTime**: Set `staleTime: Infinity` for lesson content
2. **Wrong query key**: Always use `queryKeys.screens.list(lessonId)` factory
3. **Type assertions**: Don't cast JSONB content - use discriminated union properly
4. **Animation tokens**: Use Tamagui tokens (`animation="quick"`) not custom CSS
5. **Platform-specific code**: Avoid web-only CSS, use Tamagui throughout
