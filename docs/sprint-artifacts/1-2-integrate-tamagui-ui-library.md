---
id: "1-2-integrate-tamagui-ui-library"
title: "Configure Tamagui Theme (Sunset Coral)"
status: "ready-for-review"
epic: "epic-1"
story_key: "1-2-integrate-tamagui-ui-library"
---

## Story
As a developer, I want to configure Tamagui with the Sunset Coral theme, so that I can build consistent branded interfaces across web and native.

## Acceptance Criteria
- [x] Tamagui provider wraps the app root in `_layout.tsx`
- [x] Sunset Coral theme tokens are defined in `tamagui.config.ts`
- [x] Dark mode is configured as default
- [x] Standard UI components are created: `Button`, `Card`, `Input`, `LoadingSkeleton`, `Spinner`, `EmptyState`
- [x] Components render correctly on both web and native

## Tasks/Subtasks
- [x] Configure Tamagui Configuration
    - [x] Create `tamagui.config.ts` with Sunset Coral tokens
    - [x] Configure Dark mode as default
    - [x] Add TamaguiProvider to `app/_layout.tsx`
- [x] Create Standard UI Components
    - [x] Create `components/ui/Button.tsx` (or export from index)
    - [x] Create `components/ui/Card.tsx`
    - [x] Create `components/ui/Input.tsx`
    - [x] Create `components/ui/LoadingSkeleton.tsx`
    - [x] Create `components/ui/Spinner.tsx`
    - [x] Create `components/ui/EmptyState.tsx`
    - [x] Create `components/ui/index.ts` barrel file
- [x] Verification & Testing
    - [x] Create unit tests for UI components (rendering)
    - [x] Verify web rendering
    - [x] Verify native rendering (via CI or manual check)

## Dev Notes
- Configure `tamagui.config.ts` with Sunset Coral palette.
- Create `/components/ui/` folder with primitive components.
- Set up `LoadingSkeleton` and `Spinner` for standardized loading states.
- Add `ErrorBoundary` component (optional but recommended).
- Ensure `babel.config.js` includes Tamagui plugin.

## Dev Agent Record
- **2025-12-06**: Story created.
- **2025-12-06**: Initial code files were created in previous session (bulk update). Need to verify and add tests.
- **2025-12-06**: Implemented testing infrastructure (Jest, Jest-Native). Added unit tests for Tamagui config and UI components. All tests passed.

## File List
- `tamagui.config.ts`
- `app/_layout.tsx`
- `components/ui/*`
- `babel.config.js`
- `metro.config.js`
- `package.json` (added test script)
- `jest.config.js`
- `__tests__/*`

## Change Log
- 2025-12-06: Story file created.
- 2025-12-06: Implemented Tamagui theme and UI components. Added unit tests. Story complete.
