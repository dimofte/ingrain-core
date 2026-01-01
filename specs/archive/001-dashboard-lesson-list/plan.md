# Implementation Plan: Dashboard and Lesson List Screens

**Branch**: `001-dashboard-lesson-list` | **Date**: 2025-12-21 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-dashboard-lesson-list/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement dashboard and lesson list screens for the eql learning platform. The dashboard serves as the home screen displaying the user's current lesson, practice items, and progress stats. The lesson list screen shows all available lessons in the Active Listening course with status indicators (Completed/Up Next/Locked) and click-to-expand cards revealing START/REVIEW buttons that navigate to lesson content.

**Technical Approach**: React Native Web components using Tamagui UI library, TanStack Query for data fetching with offline-first architecture, Expo Router for navigation, and Playwright E2E tests for validation.

## Technical Context

**Language/Version**: TypeScript (strict mode) with React Native Web via Expo SDK
**Primary Dependencies**: Expo SDK, React Native Web, Tamagui (UI), TanStack Query v5 (data fetching), Zustand v4 (state), Expo Router (navigation), Supabase (backend)
**Storage**: Supabase PostgreSQL for courses/lessons/progress data, AsyncStorage for TanStack Query persistence
**Testing**: Playwright (E2E - primary), Jest (unit tests for complex logic only)
**Target Platform**: Progressive Web App (web-first, mobile-responsive)
**Project Type**: Web application (React Native Web)
**Performance Goals**: Dashboard load <2s, lesson list load <2s, card expansion transitions <300ms
**Constraints**: Offline-first (read operations must work offline), <500ms navigation between screens, responsive across mobile/tablet/desktop
**Scale/Scope**: 2 screens, ~5-8 components, 1 course seeded with 5+ lessons, E2E test coverage for all P1 user stories

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. E2E Testing First ✅
**Status**: PASS
**Plan**: All P1 user stories (Dashboard Overview, Lesson List Navigation, Test Data) will have corresponding Playwright E2E tests in `/e2e/tests/dashboard-lesson-list.spec.ts` before feature completion.

### II. Query Key Factory ✅
**Status**: PASS
**Plan**: All TanStack Query hooks will use `queryKeys` factory from `@/lib/queryKeys`. New factory methods will be added for:
- `queryKeys.dashboard.overview(userId)`
- `queryKeys.lessons.list(courseId)`
- `queryKeys.lessons.detail(lessonId)`
- `queryKeys.progress.user(userId)`
- `queryKeys.practice.current(userId)`

### III. Offline-First Architecture ✅
**Status**: PASS
**Plan**:
- Dashboard and lesson list data will be fetched with TanStack Query and persisted to AsyncStorage
- `staleTime: Infinity` for lesson content (immutable)
- Read operations work offline using cached data
- Write operations (future: marking lessons complete) will use mutation queue pattern
- For this feature scope, only reads are implemented (no writes to queue)

### IV. Component Boundary Separation ✅
**Status**: PASS
**Plan**:
- Primitive UI: `/components/ui/` (Button, Card, LoadingSkeleton, EmptyState)
- Feature components: `/components/domain/` (DashboardHero, LessonCard, PracticeCard, ProgressFooter, LessonListHeader)
- Data hooks: `/hooks/` (useDashboard, useLessonList, useLessonProgress)
- No cross-boundary violations

### V. Consistent Loading States ✅
**Status**: PASS
**Plan**: All loading states will use standard components:
- `<LoadingSkeleton />` for dashboard and lesson list initial load
- `<Spinner />` for inline loading (if needed)
- `<EmptyState />` for no practice items, no lessons scenarios

**Constitution Gate Result**: ✅ PASS - All 5 principles satisfied, no violations to justify

## Project Structure

### Documentation (this feature)

```text
specs/001-dashboard-lesson-list/
├── spec.md              # Feature specification
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (technical decisions, patterns)
├── data-model.md        # Phase 1 output (entities, relationships, validation)
├── quickstart.md        # Phase 1 output (setup guide for developers)
├── contracts/           # Phase 1 output (API contracts, types)
│   ├── dashboard.ts     # Dashboard data contract
│   ├── lessons.ts       # Lesson list data contract
│   └── types.ts         # Shared TypeScript types
├── checklists/          # Quality validation
│   └── requirements.md  # Requirements checklist (already exists)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
app/
├── (tabs)/
│   ├── index.tsx                    # Dashboard screen (default route)
│   └── lessons/
│       ├── index.tsx                # Lesson list screen
│       └── [id].tsx                 # Lesson content screen (stub with back nav)

components/
├── ui/                              # Primitive components (reuse existing)
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── LoadingSkeleton.tsx
│   ├── EmptyState.tsx
│   └── Spinner.tsx
└── domain/                          # Feature-specific components (NEW)
    ├── DashboardHero.tsx            # Hero lesson card with Continue Learning
    ├── LessonCard.tsx               # Lesson card with click-to-expand
    ├── PracticeCard.tsx             # Today's Practice section
    ├── ProgressFooter.tsx           # Streak + completion percentage
    └── LessonListHeader.tsx         # Back button + course title

hooks/                               # Data fetching hooks (NEW)
├── useDashboard.ts                  # Fetch dashboard data (lesson, practice, stats)
├── useLessonList.ts                 # Fetch lesson list with progress
└── useLessonProgress.ts             # Fetch user progress for lessons

lib/
├── queryKeys.ts                     # UPDATED: Add dashboard/lesson keys
└── api/
    └── lessons.ts                  # NEW: Shared lesson/progress fetching

types/                               # Type definitions (NEW/UPDATED)
├── dashboard.ts                     # Dashboard data types
└── lesson.ts                        # UPDATED: Add lesson list types

e2e/
└── tests/
    └── dashboard-lesson-list.spec.ts # NEW: E2E tests for dashboard + lesson list

supabase/
├── migrations/                      # Schema migrations only
└── seed.sql                         # Local-only seed data
```

**Structure Decision**: This is a web application using Expo Router file-based routing. Dashboard is the index route `/app/(tabs)/index.tsx`, lesson list is `/app/(tabs)/lessons/index.tsx`, and lesson content is `/app/(tabs)/lessons/[id].tsx`. Components follow the established domain/UI separation pattern. All data fetching goes through TanStack Query hooks in `/hooks/`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations - table not needed.
