# Story 1.5 Review — Set Up Routing with Expo Router
Commit: 680d942 (branch: e1/1.5-setup-router)

## Findings
- **HIGH — Missing test IDs on tab navigation:** Tab bar buttons in `app/(tabs)/_layout.tsx` remain without `data-testid` attributes, so core navigation controls are not selectable in E2E tests. AC #8 (“All interactive elements have data-testid attributes”) is still unmet for the primary navigation.  
- **HIGH — Navigation flow to new routes not wired:** The new dynamic routes exist but there is no UI entry point to reach them: `app/(tabs)/course/index.tsx` still shows only a placeholder card (no course list or links to `/(tabs)/course/[courseId]`), and the dashboard “Start First Lesson” button is not wired to `/(tabs)/lesson/[lessonId]`. Users cannot navigate to the newly added screens, so “navigation between screens is set up” (story goal) and AC #7 (navigation works on web/native) are not satisfied.  
- **MEDIUM — Accessibility labels missing on new buttons:** Newly added buttons (e.g., back/exit in `app/(tabs)/course/[courseId].tsx` and `app/(tabs)/lesson/[lessonId].tsx`, dashboard start button, profile theme toggles) lack `accessibilityLabel` despite the project’s accessibility rule (“All interactive elements need accessibilityLabel” in `docs/project-context.md`). This blocks screen reader support and should be added alongside test IDs.

## Notes
- New unit tests only assert container/test ID presence; they do not validate routing, tab visibility, or auth guard flows, so they do not cover the acceptance criteria. No evidence of web/native navigation verification was added.***
