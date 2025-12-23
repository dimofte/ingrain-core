# Research & Technical Decisions

**Feature**: Dashboard and Lesson List Screens
**Date**: 2025-12-21
**Status**: Complete

## Overview

This document captures technical research, decisions, and patterns for implementing the dashboard and lesson list screens. All "NEEDS CLARIFICATION" items from the Technical Context have been resolved.

## Technical Decisions

### 1. Click-to-Expand Card Pattern

**Decision**: Implement single-card-expansion pattern using controlled state in parent component

**Rationale**:
- User Story 3 specifies "only one card expanded at a time"
- Click anywhere on card expands it (except when clicking the CTA button itself)
- Clicking another card collapses the first and expands the new one
- Clicking expanded card outside CTA does NOT collapse it
- This requires parent component to track which card (lesson ID) is currently expanded

**Implementation Pattern**:
```typescript
// In LessonListScreen
const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null)

// Pass to each LessonCard
<LessonCard
  lesson={lesson}
  isExpanded={expandedLessonId === lesson.id}
  onExpand={() => setExpandedLessonId(lesson.id)}
  onNavigate={() => router.push(`/lessons/${lesson.id}`)}
/>
```

**Alternatives Considered**:
- Local state in each card (rejected: can't enforce single-card-expansion)
- Zustand global state (rejected: over-engineering for UI-only state)

---

### 2. Dashboard Data Aggregation Strategy

**Decision**: Create a single `useDashboard` hook that fetches multiple data sources in parallel and combines them

**Rationale**:
- Dashboard needs: current lesson, practice item, streak count, course completion %
- These come from different tables (lessons, practice_items, user_progress, user_streaks)
- Using `useQueries` from TanStack Query allows parallel fetching with a single hook
- Reduces waterfalls and improves load time (goal: <2s)

**Implementation Pattern**:
```typescript
export function useDashboard() {
  const { data: session } = useAuth()

  return useQueries({
    queries: [
      {
        queryKey: queryKeys.lessons.current(session?.user.id),
        queryFn: () => fetchCurrentLesson(session?.user.id),
        enabled: !!session,
      },
      {
        queryKey: queryKeys.practice.current(session?.user.id),
        queryFn: () => fetchCurrentPractice(session?.user.id),
        enabled: !!session,
      },
      {
        queryKey: queryKeys.progress.stats(session?.user.id),
        queryFn: () => fetchProgressStats(session?.user.id),
        enabled: !!session,
      },
    ],
    combine: (results) => ({
      lesson: results[0].data,
      practice: results[1].data,
      stats: results[2].data,
      isPending: results.some(r => r.isPending),
      isError: results.some(r => r.isError),
    }),
  })
}
```

**Alternatives Considered**:
- Separate hooks for each data source (rejected: causes multiple loading states, harder to coordinate)
- Single Supabase query with joins (rejected: violates "no direct Supabase in hooks" pattern)
- Edge Function to combine data server-side (deferred: premature optimization for MVP)

---

### 3. Lesson Status Determination Logic

**Decision**: Calculate lesson status ("Completed", "Up Next", "Locked") in the `useLessonList` hook using user progress data

**Rationale**:
- Status depends on: lesson sequence order + user completion timestamps
- "Completed" = user_progress record exists for this lesson
- "Up Next" = first lesson without user_progress record (by sequence order)
- "Locked" = all lessons after "Up Next"
- Calculation happens once during data transformation, not in component render

**Implementation Pattern**:
```typescript
export function useLessonList(courseId: string) {
  const { data: session } = useAuth()

  return useQuery({
    queryKey: queryKeys.lessons.listWithProgress(courseId, session?.user.id),
    queryFn: async () => {
      const [lessons, progress] = await Promise.all([
        supabase.from('lessons')
          .select('*')
          .eq('course_id', courseId)
          .order('sequence_order'),
        supabase.from('user_progress')
          .select('lesson_id, completed_at')
          .eq('user_id', session?.user.id),
      ])

      const completedIds = new Set(progress.data?.map(p => p.lesson_id) || [])
      let foundUpNext = false

      return lessons.data?.map(lesson => {
        const isCompleted = completedIds.has(lesson.id)
        const isUpNext = !isCompleted && !foundUpNext
        if (isUpNext) foundUpNext = true

        return {
          ...lesson,
          status: isCompleted ? 'completed' : isUpNext ? 'up-next' : 'locked',
        }
      })
    },
    staleTime: Infinity, // Lesson content is immutable
  })
}
```

**Alternatives Considered**:
- Calculate status in component (rejected: violates separation of concerns, hard to test)
- Add `status` column to database (rejected: denormalized data, harder to maintain)
- Use Supabase RPC function (deferred: adds backend complexity for simple logic)

---

### 4. Streak Display Conditional Logic

**Decision**: Hide streak display entirely when count is 0, show only completion percentage

**Rationale**:
- From clarifications: "Hide streak display entirely until user has 1+ day streak"
- Avoids negative messaging for new users
- Footer shows only completion % when streak is 0
- Once user has 1+ streak days, both appear

**Implementation Pattern**:
```typescript
<ProgressFooter
  streak={stats.streakDays > 0 ? stats.streakDays : null}
  completionPercentage={stats.completionPercentage}
/>

// In ProgressFooter component
{streak !== null && (
  <View>
    <Text>{streak} days</Text>
    <Text>Current Streak</Text>
  </View>
)}
<View>
  <Text>{completionPercentage}%</Text>
  <Text>Course Complete</Text>
</View>
```

**Alternatives Considered**:
- Show "0 days" (rejected: clarification specified hiding)
- Show "Start your streak!" message (rejected: adds complexity, not in spec)

---

### 5. Database Seeding Approach

**Decision**: Create SQL seed script with INSERT statements for test data, run via Supabase migration

**Rationale**:
- Need realistic test data: 1 course, 5+ lessons, user progress, practice items, streak
- SQL is declarative, version-controlled, and reproducible
- Supabase migrations ensure seed runs in dev/staging environments
- Data can be reset by rolling back migration

**Implementation Pattern**:
```sql
-- supabase/seed.sql
INSERT INTO courses (id, title, description) VALUES
  ('c1', 'Active Listening', 'Master the art of active listening');

INSERT INTO lessons (id, course_id, title, description, sequence_order) VALUES
  ('l1', 'c1', 'Introduction to Active Listening', 'Learn the basics...', 1),
  ('l2', 'c1', 'Reflective Listening', 'Mirror back what you hear...', 2),
  ...

INSERT INTO user_progress (user_id, lesson_id, completed_at) VALUES
  ((SELECT id FROM auth.users LIMIT 1), 'l1', NOW() - INTERVAL '3 days'),
  ((SELECT id FROM auth.users LIMIT 1), 'l2', NOW() - INTERVAL '2 days');

INSERT INTO practice_items (user_id, description, practice_count) VALUES
  ((SELECT id FROM auth.users LIMIT 1), 'Practice reflective listening with a friend', 3);

INSERT INTO user_streaks (user_id, streak_days, last_practice_date) VALUES
  ((SELECT id FROM auth.users LIMIT 1), 7, CURRENT_DATE);
```

**Alternatives Considered**:
- TypeScript seed script (rejected: requires running separately, less declarative)
- Hardcoded data in components (rejected: not testable, not realistic)
- Edge Function to seed (rejected: migrations are standard pattern)

---

### 6. Navigation State Management

**Decision**: Use Expo Router's built-in navigation with no additional state management

**Rationale**:
- Expo Router handles: back button, URL state, navigation stack
- No need for custom back button logic (router.back() works)
- Lesson content screen stub just needs `router.back()` to return to lesson list
- Dashboard → Lesson List: `router.push('/lessons')`
- Lesson List → Lesson Content: `router.push(\`/lessons/\${id}\`)`

**Implementation Pattern**:
```typescript
// In DashboardHero
<Pressable onPress={() => router.push('/lessons')}>
  <Card>...</Card>
</Pressable>

// In LessonListHeader
<Pressable onPress={() => router.back()}>
  <Icon name="arrow-left" />
</Pressable>

// In LessonCard (when expanded)
<Button onPress={() => router.push(\`/lessons/\${lesson.id}\`)}>
  {lesson.status === 'completed' ? 'REVIEW' : 'START'}
</Button>
```

**Alternatives Considered**:
- Custom navigation state in Zustand (rejected: Expo Router already provides this)
- Hardcoded routes (rejected: not type-safe, harder to refactor)

---

### 7. Card Expansion Animation Pattern

**Decision**: Use Tamagui's animation prop with layout transitions for smooth card expansion

**Rationale**:
- Spec requires: <300ms transition, status tag fades out, content moves up, button fades in
- Tamagui provides `animation` prop for declarative animations
- Layout animations handle height changes automatically
- Can control opacity, transform, and height with single config

**Implementation Pattern**:
```tsx
<Card
  animation="quick"
  pressStyle={{ scale: 0.98 }}
  onPress={handleExpand}
>
  <YStack gap="$2">
    <Text
      animation="quick"
      opacity={isExpanded ? 0 : 1}
      height={isExpanded ? 0 : 'auto'}
    >
      {statusTag}
    </Text>

    <Text>{lesson.title}</Text>
    <Text>{lesson.description}</Text>

    <Button
      animation="quick"
      opacity={isExpanded ? 1 : 0}
      height={isExpanded ? 'auto' : 0}
      disabled={!isExpanded}
      onPress={handleNavigate}
    >
      {buttonText}
    </Button>
  </YStack>
</Card>
```

**Alternatives Considered**:
- CSS transitions (rejected: less React Native compatible)
- React Native Animated API (rejected: more verbose, Tamagui handles this)
- Reanimated library (rejected: over-engineering for simple transitions)

---

## Best Practices Applied

### TanStack Query Patterns

**Parallel Queries**: Use `useQueries` for dashboard data to fetch multiple sources in parallel
**Infinite Stale Time**: Set `staleTime: Infinity` for immutable lesson content
**Optimistic Updates**: Deferred to future stories (not needed for read-only screens)

### Tamagui UI Patterns

**Theme Tokens**: Use `$sunsetCoral` (terracotta #d46349) and `$sageGreen` (green #7c9473) from theme
**Responsive Spacing**: Use `$space` tokens (`$2`, `$3`, `$4`) instead of hardcoded values
**Pressable Feedback**: Add `pressStyle` to all tappable cards for visual feedback

### Expo Router Patterns

**File-based Routing**: Leverage `app/(tabs)/` for tab bar, `app/(tabs)/lessons/[id]` for dynamic routes
**Type-safe Navigation**: Use `router.push()` with template literals for dynamic routes
**Back Navigation**: Use `router.back()` instead of hardcoded route paths

### Testing Patterns

**E2E Test IDs**: Add `data-testid` to all interactive elements:
- `dashboard-hero-card`
- `lesson-card-{lessonId}`
- `lesson-start-button-{lessonId}`
- `lesson-review-button-{lessonId}`
- `practice-card-done-button`
- `progress-footer`

**E2E Test Structure**: Group tests by user story:
- `describe('User Story 1: View Dashboard Overview')`
- `describe('User Story 2: Navigate to Lesson List')`
- `describe('User Story 3: Interact with Lessons on Click')`

---

## Open Questions (Resolved)

All technical unknowns have been resolved through research and pattern decisions above. No blockers remain for Phase 1 design.

---

## References

- [TanStack Query useQueries](https://tanstack.com/query/latest/docs/framework/react/reference/useQueries)
- [Tamagui Animation](https://tamagui.dev/docs/core/animations)
- [Expo Router Navigation](https://docs.expo.dev/router/navigating-pages/)
- Project constitution: `.specify/memory/constitution.md`
- Project context: `docs/project-context.md`
