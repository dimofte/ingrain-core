# Research: Course Topic Hierarchy Reorganization

**Date**: 2026-01-12
**Spec**: [spec.md](./spec.md)

## Technical Context (Resolved)

| Aspect | Decision |
|--------|----------|
| Language/Version | TypeScript (strict mode) |
| Primary Dependencies | Expo SDK, React Native Web, Tamagui, TanStack Query v5, Zustand v4 |
| Storage | Supabase PostgreSQL + AsyncStorage for query persistence |
| Testing | Playwright E2E (primary), Jest (business logic only) |
| Target Platform | iOS, Android, Web (universal via Expo) |
| Project Type | Mobile/Web hybrid |
| Performance Goals | <3s page load, <200ms interactions |
| Constraints | Offline-capable (reads), schema-first DB workflow |

## Research Findings

### 1. Database Schema Pattern for Topics Table

**Decision**: Create `topics` table following existing `sections` → `lessons` pattern.

**Rationale**:
- Existing pattern uses UUID PKs, FK references with ON DELETE CASCADE
- Consistent naming: all ordering columns use `order` (not `section_order`, `topic_order`, etc.)
- Lessons currently reference `section_id` - will change to `topic_id`
- All tables have RLS enabled - topics will follow same pattern
- `description` and `duration_minutes` removed from lessons table (description now at topic level, duration not needed)

**Alternatives Considered**:
- JSONB nested structure: Rejected - loses referential integrity and makes progress tracking complex
- Virtual grouping (no DB table): Rejected - need stable topic IDs for progress tracking

### 2. Progress Tracking Schema Changes

**Decision**: Add `current_topic_id` to `user_course_progress` table.

**Rationale**:
- Current schema has `current_section_id` and `current_lesson_id`
- Adding `current_topic_id` maintains consistency
- Allows efficient lookup of user's current position without joins

**Alternatives Considered**:
- Derive topic from lesson ID via join: Rejected - adds complexity and latency
- Separate `user_topic_progress` table: Rejected - over-engineering for current needs

### 3. UI Component Refactoring Strategy

**Decision**: Refactor `components/domain/lesson-list-mock` in place, renaming to canonical taxonomy.

**Rationale**:
- Constitution Principle 0: Update existing code instead of creating new
- Mock components already have the correct UX behavior
- Renaming is straightforward: Lesson→Topic, SubLesson→Lesson

**Migration Path**:
1. Rename types in mockData.ts to canonical terms
2. Rename components: LessonCardMock→TopicCard, SubLessonItem→LessonItem
3. Update imports across codebase
4. Remove old `lesson-list` components (superseded)

### 4. Progress Calculation Logic

**Decision**: Compute statuses client-side based on `current_topic_id` and `current_lesson_id`.

**Rationale**:
- Matches existing `computeLessonStatus` pattern in `useLessonList.ts`
- Keeps DB schema simple (no denormalized status columns)
- TanStack Query caching makes recomputation cheap

**Algorithm**:
```
Section status:
  - If section_order < current_section.section_order → 'complete'
  - If section_order === current_section.section_order → 'current'
  - Otherwise → 'locked'

Topic status (within section):
  - If topic_order < current_topic.topic_order → 'completed'
  - If topic_order === current_topic.topic_order → 'active'
  - Otherwise → 'locked'

Lesson status (within topic):
  - If lesson_order < current_lesson.lesson_order → 'complete'
  - If lesson_order === current_lesson.lesson_order → 'current'
  - Otherwise → 'locked'
```

### 5. Dashboard Hero Card Changes

**Decision**: Fetch topic data for hero card instead of lesson data.

**Rationale**:
- Spec clarification: Show topic name only (not individual lesson name)
- Requires updating `useDashboard` hook to return topic info
- May need new query key in factory: `queryKeys.topics.current(courseId, userId)`

### 6. Progress Indicator Component

**Decision**: Extract progress bar logic into reusable `SectionProgressBar` component.

**Rationale**:
- Same progress bar used in dashboard and lesson list header
- FR-015 requires consistency between locations
- Shared component ensures single source of truth for gradient logic

**Props**:
- `sections`: Array of {id, status: 'complete'|'current'|'locked'}
- `currentSectionProgress`: number 0-1 (topics completed / total topics)

### 7. Query Keys Factory Extensions

**Decision**: Add topic-related keys to `lib/queryKeys.ts`.

**New Keys**:
```typescript
topics: {
  all: ['topics'] as const,
  bySection: (sectionId: string) => [...queryKeys.topics.all, 'bySection', sectionId] as const,
  current: (courseId: string, userId: string | undefined) =>
    [...queryKeys.topics.all, 'current', courseId, userId] as const,
}
```

### 8. Seed Data Structure

**Decision**: Restructure seed.sql to group existing lessons under topics.

**Rationale**:
- Current seed has 6 lessons in "Foundations" section
- Will create 2-3 topics grouping these lessons logically
- Example grouping:
  - Topic 1: "Active Listening Basics" (lessons 1-2)
  - Topic 2: "Practicing Reflection" (lessons 3-4)
  - Topic 3: "Advanced Techniques" (lessons 5-6)

## Constitution Compliance

| Principle | Status | Implementation |
|-----------|--------|----------------|
| 0. Update existing code | ✅ | Refactor mock components, don't create parallel |
| I. E2E Testing First | ✅ | E2E tests for lesson list, progress, dashboard |
| II. Query Key Factory | ✅ | Add topic keys to factory |
| III. Offline-First | ✅ | Follows existing TanStack Query + AsyncStorage pattern |
| IV. Component Boundaries | ✅ | TopicCard in domain/, types in types/ |
| V. Loading States | ✅ | Use existing LoadingSkeleton |
| VII. Schema-First DB | ✅ | Edit schemas/*.sql, generate migrations |

## Open Questions (None)

All technical decisions resolved. Ready for Phase 1 design.
