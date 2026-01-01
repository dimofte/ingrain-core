# Implementation Plan: Lesson Integration

**Branch**: `lesson-full` | **Date**: 2025-12-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/lesson-integration/spec.md`

## Summary

Integrate existing demo lesson screen components (`components/domain/lesson/`) into the real app flow by:
1. Defining TypeScript types for JSONB screen content schemas
2. Creating a lesson player component that orchestrates screen navigation with progress tracking
3. Building exit confirmation bottom sheet UI
4. Enhancing `LessonProgressHeader` to show red dots for incorrect answers
5. Seeding database with Active Listening theory (18-22 screens) and practice (8 exercises) lessons

## Technical Context

**Language/Version**: TypeScript (strict mode)
**Primary Dependencies**: Expo SDK, React Native Web, Tamagui, TanStack Query v5, Zustand v4, Expo Router
**Storage**: Supabase PostgreSQL (existing schema), AsyncStorage for query persistence
**Testing**: Playwright E2E (primary), Jest for utility functions
**Target Platform**: Web + Mobile (iOS/Android via Expo)
**Project Type**: Mobile + Web (Expo universal app)
**Performance Goals**: 60fps animations, <200ms response for UI interactions
**Constraints**: Offline-capable (lessons work once loaded), universal UI (no web-only CSS)
**Scale/Scope**: ~30 screens across 2 seed lessons, 5 screen components, 1 new orchestrator

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| **0. Update existing code** | PASS | Updating existing screen components + `[id].tsx` route, not creating new patterns |
| **I. E2E Testing First** | PASS | Will add E2E tests in `/e2e/tests/` for lesson flow |
| **II. Query Key Factory** | PASS | Will use `queryKeys.lessons.*` and `queryKeys.screens.*` |
| **III. Offline-First** | PASS | Lessons work offline once loaded; no progress persistence needed (per clarification) |
| **IV. Component Boundaries** | PASS | Screen components in `/components/domain/lesson/`, types in `/types/` |
| **V. Consistent Loading States** | PASS | Using existing `LoadingSkeleton`, `EmptyState` components |
| **VI. Git branching** | PASS | Using existing `lesson-full` branch, not creating new one |

## Project Structure

### Documentation (this feature)

```text
specs/lesson-integration/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── screen-content.ts  # TypeScript interfaces for JSONB content
└── checklists/
    └── requirements.md  # Implementation checklist
```

### Source Code (repository root)

```text
# Existing structure (updates only)
app/
└── (tabs)/
    └── lessons/
        └── [id].tsx            # UPDATE: Wire up LessonPlayer orchestrator

components/
└── domain/
    └── lesson/
        ├── LessonPlayer.tsx    # NEW: Main orchestrator component
        ├── ExitConfirmationSheet.tsx  # NEW: Bottom sheet for quit confirmation
        ├── LessonProgressHeader.tsx   # UPDATE: Add red dot support for incorrect
        ├── InformationScreen.tsx      # UPDATE: Handle optional title
        ├── MCQScreen.tsx              # UPDATE: Per-option feedback
        ├── MultiSelectScreen.tsx      # UPDATE: Stacked feedback
        ├── OrderingScreen.tsx         # Existing (already has feedback)
        ├── MatchingScreen.tsx         # Existing (animations already implemented)
        └── FeedbackSheet.tsx          # Existing

hooks/
└── useLessonScreens.ts         # NEW: Fetch screens for a lesson

types/
├── lesson.ts                   # UPDATE: Add LessonType, ScreenType
└── screen-content.ts           # NEW: JSONB content type definitions

lib/
├── api/
│   └── lessons.ts              # UPDATE: Add fetchScreensForLesson
└── queryKeys.ts                # UPDATE: Add screens.* keys

supabase/
└── seed.sql                    # NEW: Theory + Practice lesson seeds

e2e/
└── tests/
    ├── lesson-theory.spec.ts   # NEW: Theory lesson E2E flow
    └── lesson-practice.spec.ts # NEW: Practice lesson E2E flow
```

**Structure Decision**: Following existing Expo universal app structure. New code placed in appropriate directories per Component Placement rules. Orchestrator logic in hooks (data fetching) and domain components (UI).

## Complexity Tracking

> No Constitution violations requiring justification.

N/A - All principles satisfied with standard patterns.

## Phase 0: Research Summary

See [research.md](./research.md) for detailed findings. Key decisions:

1. **Lesson Player Architecture**: Single `LessonPlayer` component manages screen array and current index. Uses local React state (not Zustand) since progress isn't persisted.

2. **Exit Confirmation**: Tamagui `Sheet` component for bottom sheet (cross-platform compatible).

3. **Animation Approach**: Tamagui's built-in animation tokens (`animation="quick"`, `animation="slower"`) for color transitions in matching exercise.

4. **JSONB Type Safety**: Discriminated union type with `screen_type` as discriminator. Zod validation optional (defer to implementation).

## Phase 1: Design Artifacts

### Data Model
See [data-model.md](./data-model.md)

### API Contracts
See [contracts/screen-content.ts](./contracts/screen-content.ts)

### Quickstart
See [quickstart.md](./quickstart.md)
