# Implementation Plan: Adaptive Exercise Repetition Queue

**Branch**: `mistake-repetition` | **Date**: 2026-01-01 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/adaptive-repetition-queue/spec.md`

## Summary

Implement spaced repetition for failed exercises with two mechanisms:
1. **Same-lesson retry**: Failed exercises repeat at lesson end until correct ("Let's try this again")
2. **Cross-lesson review**: Failed exercises (from previous days) inject into new lessons ("Recap past mistake")

Leverages existing `user_exercise_mistakes` table with schema extensions. Extends LessonPlayer component with retry queue and injection logic.

## Technical Context

**Language/Version**: TypeScript (strict mode)
**Primary Dependencies**: Expo SDK, React Native Web, Tamagui, TanStack Query v5, Zustand v4, Supabase
**Storage**: Supabase PostgreSQL (extend existing `user_exercise_mistakes` table)
**Testing**: Playwright E2E (primary), Jest (unit tests for injection logic)
**Target Platform**: Web (PWA) + iOS/Android via Expo
**Project Type**: Mobile-first web app
**Performance Goals**: < 100ms injection overhead, < 1s mastery update
**Constraints**: Offline-first (Constitution III), Query Key Factory (Constitution II)
**Scale/Scope**: MVP: 100-500 beta users

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Implementation |
|-----------|--------|----------------|
| **0. Update existing code** | ✅ PASS | Extends existing `user_exercise_mistakes` table, `LessonPlayer` component |
| **I. E2E Testing First** | ✅ PLANNED | E2E tests in `/e2e/tests/mistake-repetition.spec.ts` |
| **II. Query Key Factory** | ✅ PLANNED | Add `queryKeys.mistakes.*` to factory |
| **III. Offline-First** | ✅ PLANNED | Optimistic updates, mutation queue for mistake recording |
| **IV. Component Boundaries** | ✅ PASS | API in `/lib/api/`, hooks in `/hooks/`, UI in `/components/domain/lesson/` |
| **V. Consistent Loading States** | ✅ PLANNED | Use standard `<LoadingSkeleton />` for review fetch |
| **VI. Git Branching** | ✅ PASS | Using existing `mistake-repetition` branch |

**Re-check after Phase 1**: All principles satisfied. No violations requiring justification.

## Project Structure

### Documentation (this feature)

```text
specs/adaptive-repetition-queue/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 research output
├── data-model.md        # Phase 1 data model
├── quickstart.md        # Phase 1 implementation guide
└── checklists/
    └── requirements.md  # Quality checklist
```

### Source Code (repository root)

```text
# Files to CREATE
supabase/migrations/YYYYMMDD_add_mistake_repetition_fields.sql
types/exercise-mistakes.ts
lib/api/exercise-mistakes.ts
lib/lesson-utils.ts
hooks/useExerciseMistakes.ts
components/domain/lesson/RetryIndicator.tsx
e2e/tests/mistake-repetition.spec.ts

# Files to UPDATE
types/database.ts                    # Regenerate from Supabase
lib/queryKeys.ts                     # Add mistakes.* keys
hooks/useLessonScreens.ts            # Inject reviews
components/domain/lesson/LessonPlayer.tsx        # Retry logic + review handling
components/domain/lesson/LessonProgressHeader.tsx # RetryIndicator slot
```

**Structure Decision**: Mobile-first web app structure. All lesson-related components in `/components/domain/lesson/`. New API functions in `/lib/api/`. Hooks in `/hooks/`.

## Implementation Phases

### Phase 1: Database & Types
- Create migration for schema extensions
- Regenerate TypeScript types
- Add query key factory entries
- Add TypeScript interfaces

### Phase 2: API Layer
- Create exercise mistakes API functions
- Create TanStack Query hooks with optimistic updates
- Implement offline mutation queue

### Phase 3: Same-Lesson Retry
- Add retry queue state to LessonPlayer
- Implement retry phase navigation
- Integrate mistake recording on incorrect answers
- Create RetryIndicator component ("Let's try this again")

### Phase 4: Cross-Lesson Review
- Create injection utility function
- Extend useLessonScreens to fetch and inject reviews
- Handle mastery update on correct review
- Show "Recap past mistake" indicator

### Phase 5: Edge Cases & Polish
- Short lesson handling (< 6 screens)
- Review mode exclusion
- Same-day exclusion logic
- Empty queue handling

### Phase 6: E2E Tests
- Same-lesson retry flow
- Cross-lesson review injection
- Same-day exclusion
- Mastery update verification

## Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Extend existing table | `user_exercise_mistakes` | DRY - table already exists with correct structure |
| Content snapshot | Store in JSONB | Exercise content may change; reviews show original |
| Selection priority | FIFO (oldest first) | Ensures all mistakes eventually reviewed |
| Mastery threshold | Single correct answer | MVP simplicity |
| Injection timing | Pre-lesson fetch | Avoids mid-lesson re-renders |
| Same-day exclusion | Date filter in query | Enforces spaced repetition |

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Migration breaks existing data | Backfill lesson_id from screens table |
| Injection slows lesson load | Query indexed, limit 2 reviews |
| Offline mistake recording | Zustand mutation queue, retry on reconnect |
| Review content mismatch | Store complete content snapshot in JSONB |

## Related Artifacts

- [spec.md](./spec.md) - Feature specification with all requirements
- [research.md](./research.md) - Phase 0 research findings
- [data-model.md](./data-model.md) - Database schema and types
- [quickstart.md](./quickstart.md) - Step-by-step implementation guide

## Next Steps

Run `/speckit.tasks` to generate actionable task list from this plan.
