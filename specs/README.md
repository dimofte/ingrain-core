# EQL Feature Specifications

Feature specifications organized by epic.
These specs are based on user stories from `/docs/epics.md`, which are tracked as GitHub issues. Even if implementation details in epics.md drift out of sync, the story structure remains authoritative for issue tracking.

## Epics

| Epic | Branch | Description |
|------|--------|-------------|
| [1-foundation](./1-foundation/) | `1-foundation` | Project setup, Tamagui, Supabase, routing, CI/CD |
| [2-auth](./2-auth/) | `2-auth` | Google/Apple OAuth, session persistence |
| [3-lesson-engine](./3-lesson-engine/) | `3-lesson-engine` | Screen navigation, 5 exercise types, feedback |
| [4-progress-engagement](./4-progress-engagement/) | `4-progress-engagement` | Dashboard, streaks, milestones, notifications |
| [5-practice-homework](./5-practice-homework/) | `5-practice-homework` | Homework selection, practice tracking |
| [6-mvp-polish](./6-mvp-polish/) | `6-mvp-polish` | QA checklist, loading states, onboarding |

## Implementation Order

1. **Epic 1** - Foundation (no dependencies)
2. **Epic 2** - Auth (depends on 1)
3. **Epic 3** - Lesson Engine (depends on 1, 2)
4. **Epic 4** - Progress & Engagement (depends on 3)
5. **Epic 5** - Practice & Homework (depends on 3, 4)
6. **Epic 6** - MVP Polish (depends on all)

## Project-Wide Documentation

For architecture, patterns, and implementation rules, see:

- **`/docs/architecture.md`** - Tech stack, project structure, architectural decisions
- **`/docs/project-context.md`** - Critical implementation rules and anti-patterns
- **`/docs/design/ux-design-specification.md`** - Design system, colors, typography
- **`/docs/data/db.md`** - Database schema
- **`.specify/memory/constitution.md`** - Project constitution with 5 core principles


