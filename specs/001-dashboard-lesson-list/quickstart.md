# Quick Start Guide: Dashboard and Lesson List

**Feature**: Dashboard and Lesson List Screens
**Branch**: `001-dashboard-lesson-list`
**For**: Developers implementing this feature

## Overview

This guide helps you quickly set up and implement the dashboard and lesson list screens. Follow these steps in order.

## Prerequisites

- [ ] Node.js and pnpm installed
- [ ] Supabase CLI installed (`brew install supabase/tap/supabase`)
- [ ] Playwright installed (or will be installed via `pnpm install`)
- [ ] Authenticated user session (from previous Epic 1: Auth)
- [ ] Database tables exist: `courses`, `sections`, `lessons`, `user_course_progress`, `user_lesson_progress`, `user_practice`, `user_streaks`

## Step 1: Checkout Branch

```bash
git checkout 001-dashboard-lesson-list
pnpm install
```

## Step 2: Seed Test Data

Run the local seed script (`supabase/seed.sql`) to create test data:

```bash
# Start local Supabase (if not already running)
pnpm supabase start

# Run migrations + seed (`supabase/seed.sql`)
pnpm supabase db reset
```

**Verify seed data**:
```bash
# Check courses table
psql -h localhost -p 54322 -U postgres -d postgres \
  -c "SELECT * FROM courses;"

# Check lessons table
psql -h localhost -p 54322 -U postgres -d postgres \
  -c "SELECT id, name, lesson_order FROM lessons ORDER BY lesson_order;"

# Check user progress
psql -h localhost -p 54322 -U postgres -d postgres \
  -c "SELECT * FROM user_course_progress;"
```

Expected: 1 course (Active Listening), 5+ lessons, 2-3 user_progress records, 1 practice item, 1 streak record

## Step 3: Update Query Keys Factory

Add new query key methods to `lib/queryKeys.ts`:

```typescript
// In lib/queryKeys.ts
export const queryKeys = {
  // ... existing keys ...

  dashboard: {
    overview: (userId: string | undefined) =>
      ['dashboard', 'overview', userId] as const,
  },

  lessons: {
    list: (courseId: string) =>
      ['lessons', 'list', courseId] as const,
    listWithProgress: (courseId: string, userId: string | undefined) =>
      ['lessons', 'list', courseId, 'with-progress', userId] as const,
    detail: (lessonId: string) =>
      ['lessons', 'detail', lessonId] as const,
    current: (userId: string | undefined) =>
      ['lessons', 'current', userId] as const,
  },

  progress: {
    user: (userId: string | undefined) =>
      ['progress', 'user', userId] as const,
    stats: (userId: string | undefined) =>
      ['progress', 'stats', userId] as const,
  },

  practice: {
    current: (userId: string | undefined) =>
      ['practice', 'current', userId] as const,
  },
}
```

## Step 4: Create TypeScript Types

Copy types from contracts to actual source:

```bash
# Create types directory if doesn't exist
mkdir -p types

# Copy type definitions
cp specs/001-dashboard-lesson-list/contracts/types.ts types/dashboard.ts
cp specs/001-dashboard-lesson-list/contracts/types.ts types/lesson.ts
```

Or implement types inline in each file (your choice based on project conventions).

## Step 5: Implement Data Fetching Hooks

Create hooks in order of dependency:

### 5a. Create `hooks/useLessonList.ts`

```typescript
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'
import type { LessonListData, LessonWithStatus } from '@/types/dashboard'

export function useLessonList(courseId: string) {
  const { data: session } = useAuth()

  return useQuery({
    queryKey: queryKeys.lessons.listWithProgress(courseId, session?.user.id),
    queryFn: async () => {
      // Fetch lessons and progress in parallel
      const [lessonsResponse, progressResponse] = await Promise.all([
        supabase
          .from('lessons')
          .select('*')
          .eq('course_id', courseId)
          .order('sequence_order'),
        session?.user.id
          ? supabase
              .from('user_progress')
              .select('lesson_id, completed_at')
              .eq('user_id', session.user.id)
          : Promise.resolve({ data: [], error: null }),
      ])

      if (lessonsResponse.error) throw lessonsResponse.error

      const completedIds = new Set(
        progressResponse.data?.map(p => p.lesson_id) || []
      )
      let foundUpNext = false

      const lessons: LessonWithStatus[] = (lessonsResponse.data || []).map(lesson => {
        const isCompleted = completedIds.has(lesson.id)
        const isUpNext = !isCompleted && !foundUpNext
        if (isUpNext) foundUpNext = true

        return {
          ...lesson,
          status: isCompleted ? 'completed' : isUpNext ? 'up-next' : 'locked',
        }
      })

      return lessons
    },
    staleTime: Infinity, // Lesson content is immutable
    enabled: !!courseId,
  })
}
```

### 5b. Create `hooks/useDashboard.ts`

```typescript
import { useQueries } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'
import type { DashboardData } from '@/types/dashboard'

export function useDashboard(courseId: string) {
  const { data: session } = useAuth()
  const userId = session?.user.id

  const results = useQueries({
    queries: [
      // Query 1: Current lesson
      {
        queryKey: queryKeys.lessons.current(userId),
        queryFn: async () => {
          // Implementation per contracts/dashboard.ts
          // ... fetch current lesson logic
        },
        enabled: !!userId && !!courseId,
      },
      // Query 2: Current practice
      {
        queryKey: queryKeys.practice.current(userId),
        queryFn: async () => {
          // Implementation per contracts/dashboard.ts
          // ... fetch current practice logic
        },
        enabled: !!userId,
      },
      // Query 3: Dashboard stats
      {
        queryKey: queryKeys.progress.stats(userId),
        queryFn: async () => {
          // Implementation per contracts/dashboard.ts
          // ... fetch stats logic
        },
        enabled: !!userId && !!courseId,
      },
    ],
  })

  return {
    data: {
      currentLesson: results[0].data,
      currentPractice: results[1].data,
      stats: results[2].data,
    } as DashboardData,
    isPending: results.some(r => r.isPending),
    isError: results.some(r => r.isError),
    refetch: () => results.forEach(r => r.refetch()),
  }
}
```

## Step 6: Implement UI Components

Create components in dependency order (primitives → domain):

### 6a. Domain Components

1. `components/domain/DashboardHero.tsx` - Hero lesson card
2. `components/domain/PracticeCard.tsx` - Practice section
3. `components/domain/ProgressFooter.tsx` - Streak + completion
4. `components/domain/LessonCard.tsx` - Expandable lesson card
5. `components/domain/LessonListHeader.tsx` - Back button + title

**Important**: Add `data-testid` to ALL interactive elements!

### 6b. Screen Components

1. `app/(tabs)/index.tsx` - Dashboard screen
2. `app/(tabs)/lessons/index.tsx` - Lesson list screen
3. `app/(tabs)/lessons/[id].tsx` - Lesson content stub (with back button)

## Step 7: Write E2E Tests

Create `e2e/tests/dashboard-lesson-list.spec.ts`:

```typescript
import { test, expect } from '@playwright/test'

test.describe('User Story 1: View Dashboard Overview', () => {
  test('displays dashboard with current lesson', async ({ page }) => {
    await page.goto('http://localhost:8081')

    // Verify dashboard loads
    await expect(page.getByTestId('dashboard-hero-card')).toBeVisible()

    // Verify practice section
    await expect(page.getByTestId('practice-card')).toBeVisible()

    // Verify footer stats
    await expect(page.getByTestId('progress-footer')).toBeVisible()
  })
})

test.describe('User Story 2: Navigate to Lesson List', () => {
  test('navigates from dashboard to lesson list', async ({ page }) => {
    await page.goto('http://localhost:8081')

    // Click hero card
    await page.getByTestId('dashboard-hero-card').click()

    // Verify navigation
    await expect(page).toHaveURL(/.*\/lessons/)
    await expect(page.getByTestId('lesson-list-header')).toBeVisible()
  })

  test('navigates back from lesson list to dashboard', async ({ page }) => {
    await page.goto('http://localhost:8081/lessons')

    // Click back button
    await page.getByTestId('back-button').click()

    // Verify navigation
    await expect(page).toHaveURL('http://localhost:8081/')
  })
})

test.describe('User Story 3: Interact with Lessons on Click', () => {
  test('expands lesson card on click', async ({ page }) => {
    await page.goto('http://localhost:8081/lessons')

    // Click first lesson card
    const firstCard = page.getByTestId(/lesson-card-/).first()
    await firstCard.click()

    // Verify button appears
    await expect(page.getByTestId(/lesson-.*-button-/).first()).toBeVisible()
  })
})
```

Run tests:
```bash
# Start dev server
pnpm dev

# In another terminal, run E2E tests
pnpm test:e2e
```

## Step 8: Manual Testing Checklist

- [ ] Dashboard loads in <2 seconds
- [ ] Current lesson card displays correct lesson
- [ ] Practice section shows practice item with count (or "Add Practice" button)
- [ ] Footer shows streak (if >= 1) and completion percentage
- [ ] Clicking hero card navigates to lesson list
- [ ] Lesson list displays all lessons in correct order
- [ ] Completed lessons show green border + "Completed" tag
- [ ] Up Next lesson shows terracotta border + "Up Next" tag
- [ ] Locked lessons show neutral border + "Locked" tag
- [ ] Clicking lesson card expands it (tag fades, button appears)
- [ ] Clicking different card collapses first and expands new one
- [ ] Clicking expanded card outside button does NOT collapse it
- [ ] START/REVIEW buttons navigate to lesson content screen
- [ ] Lesson content screen has working back button
- [ ] All transitions complete in <300ms
- [ ] Responsive on mobile/tablet/desktop

## Step 9: Update Documentation

After implementation complete:

```bash
# Update epics.md to reflect current implementation
# Mark user stories as complete in sprint-status.yaml
```

## Common Issues

### Issue: "Query key not found"
**Fix**: Make sure you added new keys to `lib/queryKeys.ts` per Step 3

### Issue: "No data loading"
**Fix**: Check Supabase connection, verify seed data exists, check RLS policies allow reads

### Issue: "Type errors in components"
**Fix**: Ensure types are properly imported from contracts, check strict mode compliance

### Issue: "E2E tests failing"
**Fix**: Verify `data-testid` attributes match test selectors, check dev server is running on correct port

### Issue: "Card expansion animation janky"
**Fix**: Use Tamagui `animation="quick"` prop, check for layout thrashing in component

## Performance Tips

1. **Dashboard load time**: Use `useQueries` for parallel fetching (already in hook design)
2. **Lesson list load time**: Set `staleTime: Infinity` for immutable lesson content
3. **Card animations**: Use Tamagui animations (GPU-accelerated) not CSS transitions
4. **Offline support**: TanStack Query persistence should "just work" if configured correctly

## Next Steps

After this feature is complete, run:

```bash
/speckit.tasks  # Generate task breakdown
```

This will create `tasks.md` with detailed implementation tasks sized for 200k token context.

## References

- Feature spec: `specs/001-dashboard-lesson-list/spec.md`
- Implementation plan: `specs/001-dashboard-lesson-list/plan.md`
- Research decisions: `specs/001-dashboard-lesson-list/research.md`
- Data model: `specs/001-dashboard-lesson-list/data-model.md`
- API contracts: `specs/001-dashboard-lesson-list/contracts/`
- Project context: `docs/project-context.md`
- Constitution: `.specify/memory/constitution.md`
