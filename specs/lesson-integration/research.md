# Research: Lesson Integration

## 1. Lesson Player Architecture

### Decision
Single `LessonPlayer` component that receives screens array and manages navigation via local React state (`useState` for `currentIndex`, `screenResults` array).

### Rationale
- Progress is NOT persisted between sessions (per clarification FR-031)
- No need for global state (Zustand) since state lives only during lesson playback
- Simple parent-child prop passing for screen components
- Easy to test - pure component receiving data

### Alternatives Considered
1. **Zustand store for lesson progress**: Rejected - adds unnecessary complexity since progress resets on lesson exit
2. **URL-based screen navigation**: Rejected - creates browser history entries for each screen, awkward UX on back button
3. **Context provider**: Rejected - overkill for single-component scope

## 2. Exit Confirmation UI

### Decision
Use Tamagui `Sheet` component for bottom sheet modal with overlay.

### Rationale
- Tamagui Sheet is cross-platform (web + native)
- Built-in backdrop/overlay with customizable opacity
- Animation handled automatically
- Matches existing design patterns in the app

### Alternatives Considered
1. **React Native Modal**: Less styling control, different behavior web vs native
2. **Custom overlay + animated view**: More code, reinventing wheel
3. **Alert dialog**: Wrong UX pattern, not a bottom sheet

### Implementation Notes
```tsx
<Sheet open={showExit} onOpenChange={setShowExit} snapPoints={[200]}>
  <Sheet.Overlay backgroundColor="rgba(51, 38, 29, 0.4)" />
  <Sheet.Frame>
    <Text>Quit lesson?</Text>
    <Button onPress={handleContinue}>Continue learning</Button>
    <Button variant="ghost" onPress={handleLeave}>Leave</Button>
  </Sheet.Frame>
</Sheet>
```

## 3. Progress Dot Coloring

### Decision
Extend `LessonProgressHeader` to accept `screenResults` array with per-screen status.

### Rationale
- Minimal API change - single new prop
- Component remains pure - receives data, doesn't manage it
- Easy to calculate colors based on result

### Type Definition
```typescript
type ScreenResult = 'correct' | 'incorrect' | 'info' | null;
// null = not yet completed
// 'info' = info screen (always green when completed)
// 'correct' = exercise answered correctly (green)
// 'incorrect' = exercise answered incorrectly (red)
```

### Color Mapping
| State | Color Token |
|-------|-------------|
| Not completed (future) | `$border` |
| Current | `$primary` |
| Completed - info/correct/matching | `$successLight` |
| Completed - incorrect | `$accentSoft` |

## 4. Animation for Matching Error Flash

### Decision
Use Tamagui animation tokens with asymmetric timing.

### Rationale
- Tamagui animations work cross-platform
- Tokens already defined: `quickest` (~150ms), `slower` (~300ms)
- Existing `MatchingScreen.tsx` already uses this pattern

### Existing Implementation (no changes needed)
```tsx
const animationSpeed = (state === 'error-flash' ? 'quickest' : 'slower') as any;
<Stack animation={animationSpeed} backgroundColor={backgroundColor} />
```

## 5. JSONB Content Type Safety

### Decision
Create discriminated union types with `screen_type` as discriminator. No runtime validation initially.

### Rationale
- TypeScript types provide compile-time safety
- Database already constrains `screen_type` to valid values
- Runtime validation (Zod) can be added later if needed
- Keeps initial implementation simple

### Type Structure
```typescript
type ScreenContent =
  | { screen_type: 'info'; content: InfoScreenContent }
  | { screen_type: 'multiple_choice_single'; content: MCQSingleContent }
  | { screen_type: 'multiple_choice_multi'; content: MCQMultiContent }
  | { screen_type: 'ordering'; content: OrderingContent }
  | { screen_type: 'matching'; content: MatchingContent };
```

## 6. Seed Data Strategy

### Decision
Single SQL seed file with INSERT statements for course → section → lessons → screens hierarchy.

### Rationale
- SQL seeds are idempotent with `ON CONFLICT DO NOTHING`
- Easy to run via `supabase db seed`
- Content matches existing `ACTIVE_LISTENING_COURSE_ID` constant
- Theory lesson follows "Loop" rhythm from `create-theory-lesson.md` prompt

### Content Structure
1. **Theory Lesson** (20 screens):
   - Loop 1: 4 info screens → 1 MCQ quiz
   - Loop 2: 4 info screens → 1 MCQ quiz
   - Loop 3: 4 info screens → 1 MCQ quiz
   - Loop 4: 3 info screens → 1 MCQ quiz
   - Key Insight: 1 info screen (outro)

2. **Practice Lesson** (8 screens):
   - 3 MCQ single-select
   - 2 MCQ multi-select
   - 2 ordering
   - 1 matching

## 7. Data Fetching Pattern

### Decision
New hook `useLessonScreens(lessonId)` using TanStack Query with `queryKeys.screens.list(lessonId)`.

### Rationale
- Follows existing pattern from `useLessonList`
- Uses query key factory per Constitution
- Separate from lesson metadata fetch
- `staleTime: Infinity` for cached content

### Query Key Addition
```typescript
// lib/queryKeys.ts
export const queryKeys = {
  // ... existing
  screens: {
    all: ['screens'] as const,
    list: (lessonId: string) => [...queryKeys.screens.all, 'list', lessonId] as const,
  },
};
```

## 8. Navigation After Lesson Complete/Exit

### Decision
Use `router.replace(TAB_ROUTES.LESSON_LIST)` for both completion and exit.

### Rationale
- `replace` prevents back navigation to completed/exited lesson
- Consistent with existing `handleBack` patterns in the app
- User expects clean slate when re-entering

### Implementation
```typescript
const handleLessonComplete = () => {
  router.replace(TAB_ROUTES.LESSON_LIST as Href);
};

const handleLeave = () => {
  router.replace(TAB_ROUTES.LESSON_LIST as Href);
};
```
