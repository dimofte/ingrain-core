# Quickstart: Course Topic Hierarchy Implementation

**Date**: 2026-01-12
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## Prerequisites

- [ ] Read [spec.md](./spec.md) - understand requirements
- [ ] Read [data-model.md](./data-model.md) - understand schema changes
- [ ] Read [contracts/data-layer.ts](./contracts/data-layer.ts) - understand interfaces

## Implementation Order

### Phase 1: Database Schema

1. **Add topics table** to `supabase/schemas/tables.sql`
   - Columns: `id`, `section_id`, `name`, `description`, `order`, `created_at`
2. **Modify lessons table**
   - Change FK: `section_id` → `topic_id`
   - Remove columns: `description`, `duration_minutes`
   - Rename: `lesson_order` → `order`
3. **Modify user_course_progress** - add `current_topic_id`
4. **Add RLS policy** for topics in `supabase/schemas/rls-policies.sql`
5. **Add index** for topics in `supabase/schemas/indexes.sql`
6. **Generate migration**: `supabase db diff -f add-topics-table`
7. **Update seed data** in `supabase/seed.sql`
8. **Apply changes**: `supabase db reset`
9. **Regenerate types**: `pnpm db:types`

### Phase 2: TypeScript Types

1. **Create** `types/topic.ts` with Topic, TopicStatus, TopicWithLessons
2. **Create** `types/section.ts` with Section, SectionStatus, SectionWithTopics
3. **Update** `types/lesson.ts` - change section_id to topic_id
4. **Update** `types/database.ts` - regenerate from schema

### Phase 3: Data Layer

1. **Add query keys** to `lib/queryKeys.ts`:
   ```typescript
   topics: {
     all: ['topics'] as const,
     bySection: (sectionId: string) => [..., 'bySection', sectionId],
     current: (courseId: string, userId: string | undefined) => [..., 'current', courseId, userId],
   },
   courses: {
     // Add:
     structure: (courseId: string, userId: string | undefined) => [..., 'structure', courseId, userId],
   }
   ```

2. **Create** `lib/api/topics.ts`:
   - `fetchTopicsForSection(sectionId)`
   - `fetchLessonsForTopic(topicId)`
   - `fetchCourseStructure(courseId)` - joins sections → topics → lessons

3. **Update** `lib/api/progress.ts`:
   - Add `fetchCurrentTopic(userId, courseId)`
   - Update `fetchUserCourseProgress` to include `current_topic_id`

4. **Create** `hooks/useCourseStructure.ts`:
   - Fetches full hierarchy with computed statuses
   - Replaces `useLessonList`

5. **Create** `hooks/useCurrentTopic.ts`:
   - For dashboard hero card

6. **Update** `hooks/useLessonProgress.ts`:
   - Add `topicId` to `CompleteLessonParams`
   - Invalidate topic-related queries

### Phase 4: UI Components

1. **Refactor** `components/domain/lesson-list-mock/`:
   - Rename `mockData.ts` types: Lesson→Topic, SubLesson→Lesson
   - Rename `LessonCardMock.tsx` → `TopicCard.tsx`
   - Rename `SubLessonItem.tsx` → `LessonItem.tsx`
   - Rename `LessonStatus` → `TopicStatus`
   - Update all imports

2. **Create** `components/domain/progress/SectionProgressBar.tsx`:
   - Extract from `LessonListMockHeader`
   - Reusable for dashboard and lesson list

3. **Update** `components/domain/dashboard/DashboardHero.tsx`:
   - Accept topic instead of lesson
   - Display topic name and description

4. **Add** `components/domain/dashboard/CourseProgressBar.tsx`:
   - New component under hero card
   - Uses `SectionProgressBar`

5. **Delete** `components/domain/lesson-list/` (superseded)

### Phase 5: Page Integration

1. **Update** `app/(tabs)/lessons/index.tsx`:
   - Use `useCourseStructure` instead of `useLessonList`
   - Render sections with `SectionHeader` and `TopicCard`
   - Use refactored `LessonListMockHeader` as sticky header

2. **Update** `app/(tabs)/index.tsx` (Dashboard):
   - Add `CourseProgressBar` under hero
   - Use `useCurrentTopic` for hero card

3. **Update** `hooks/useDashboard.ts`:
   - Return `currentTopic` instead of `currentLesson`

### Phase 6: E2E Tests

1. **Create** `e2e/tests/lesson-list-topics.spec.ts`:
   - Test section/topic/lesson display
   - Test expand/collapse behavior
   - Test progress dots

2. **Create** `e2e/tests/progress-indicators.spec.ts`:
   - Test dashboard progress bar
   - Test lesson list header progress

3. **Update** existing lesson completion tests

## Key Files to Modify

| File | Change |
|------|--------|
| `supabase/schemas/tables.sql` | Add topics table, modify lessons |
| `supabase/seed.sql` | Restructure with topics |
| `lib/queryKeys.ts` | Add topic keys |
| `lib/api/topics.ts` | New file |
| `lib/api/progress.ts` | Add current_topic_id |
| `hooks/useCourseStructure.ts` | New hook |
| `hooks/useCurrentTopic.ts` | New hook |
| `components/domain/lesson-list-mock/*` | Rename to topic terminology |
| `components/domain/dashboard/DashboardHero.tsx` | Use topic |
| `app/(tabs)/lessons/index.tsx` | Use new structure |
| `app/(tabs)/index.tsx` | Add progress bar |

## Testing Checklist

- [ ] Topics table created with correct FK
- [ ] Lessons reference topic_id instead of section_id
- [ ] user_course_progress has current_topic_id
- [ ] Seed data groups lessons into topics
- [ ] Lesson list shows sections → topics → lessons
- [ ] Topic cards expand/collapse correctly
- [ ] Active topic is always expanded
- [ ] Progress dots reflect lesson completion
- [ ] Dashboard shows progress bar
- [ ] Dashboard hero shows topic name
- [ ] Lesson completion updates topic progress
- [ ] Topic completion unlocks next topic
- [ ] E2E tests pass
