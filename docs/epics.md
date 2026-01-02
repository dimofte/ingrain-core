# eql-ui - Epic Breakdown

**Author:** BD
**Date:** 2025-11-12
**Project Level:** Medium-High Complexity
**Target Scale:** MVP: 100-500 beta users

---

## Overview

This document provides the complete epic and story breakdown for eql-ui, decomposing the requirements from the [PRD](./PRD.md) into implementable stories.

### Epic Summary

**Epic 1: Project Foundation & Infrastructure**
Establishes the technical foundation with Expo, React Native Web, Tamagui, and Supabase, enabling all subsequent development.

**Epic 2: User Authentication & Onboarding**
Users can create accounts, log in securely, and manage sessions. (The onboarding welcome screen is deferred to Epic 6.)

**Epic 3: Lesson Engine & Content Delivery**
The core learning experience - users complete interactive lessons with multiple exercise types (multiple choice, ordering, matching) in a screen-by-screen flow.

**Epic 4: Progress, Navigation & Engagement**
Users stay motivated through progress tracking, streaks, milestones, and daily notifications while navigating their learning journey.

**Epic 5: Real-World Practice & Homework**
Users bridge in-app learning to real-life behavior change through homework selection, tracking, and self-reporting.

**Epic 6: MVP Release Readiness & Final Touches**
Prepare the MVP for release with a lightweight QA checklist and final UX polish. Includes deferred/optional items moved out of the core MVP path.

---

## Epic 1: Project Foundation & Infrastructure

**Goal:** Establish a solid technical foundation with Expo, React Native Web, Tamagui, and Supabase that enables all subsequent feature development. This epic creates the project skeleton, core data models, and deployment infrastructure.

### Story 1.1: Initialize Project with create-expo-stack

As a developer,
I want to set up the project with the create-expo-stack template,
So that I have a working foundation with Expo Router, Tamagui, and Supabase pre-configured.

**Acceptance Criteria:**

**Given** a new project needs to be created
**When** I run `npx create-expo-stack@latest eql-ui --expo-router --tamagui --supabase`
**Then** the project structure is created with TypeScript configuration
**And** Expo Router is pre-configured with file-based routing
**And** Tamagui is integrated with default theme
**And** Supabase client is initialized with environment variables
**And** Development server runs on both web and native targets
**And** Hot reload works for both platforms

**Prerequisites:** None (first story)

**Technical Notes:** Use `create-expo-stack` (not `create-expo-app`) as it bundles Expo Router, Tamagui, and Supabase setup. Configure `app.json` for web support. Verify Metro bundler and web bundling work correctly.


---

### Story 1.2: Configure Tamagui Theme (Sunset Coral)

As a developer,
I want to configure Tamagui with the Sunset Coral theme,
So that I can build consistent branded interfaces across web and native.

**Acceptance Criteria:**

**Given** the Expo project is initialized with Tamagui
**When** I configure the custom theme tokens
**Then** Tamagui provider wraps the app root in `_layout.tsx`
**And** Sunset Coral theme tokens are defined in `tamagui.config.ts`
**And** Dark mode is configured as default
**And** Standard UI components are created: `Button`, `Card`, `Input`, `LoadingSkeleton`, `Spinner`, `EmptyState`
**And** Components render correctly on both web and native

**Prerequisites:** Story 1.1 (project initialization)

**Technical Notes:** Configure `tamagui.config.ts` with Sunset Coral palette. Create `/components/ui/` folder with primitive components. Set up `LoadingSkeleton` and `Spinner` for standardized loading states. Add `ErrorBoundary` component.

---

### Story 1.3: Set Up Data Layer (Supabase + TanStack Query)

As a developer,
I want to configure Supabase client and TanStack Query with offline persistence,
So that I have a robust data layer with caching and offline support.

**Acceptance Criteria:**

**Given** the project structure exists
**When** I set up the data layer
**Then** Supabase client is initialized in `lib/supabase.ts`
**And** TanStack Query is configured with AsyncStorage persist in `lib/queryClient.ts`
**And** Query key factory is created in `lib/queryKeys.ts` (REQUIRED pattern)
**And** Environment variables are configured for Supabase credentials
**And** Database connection is verified with a test query
**And** Zustand stores are created: `useAuthStore`, `useProgressStore`, `useSettingsStore`

**Prerequisites:** Story 1.1 (project initialization)

**Technical Notes:** Install `@supabase/supabase-js`, `@tanstack/react-query`, `@tanstack/react-query-persist-client`. Create `lib/queryKeys.ts` with factory pattern (mandatory for consistency). Configure `staleTime: Infinity` for lesson content. Create Zustand stores in `/stores/` folder. Use Immer middleware selectively (ProgressStore, SettingsStore use Immer; AuthStore skips it).

---

### Story 1.4: Create Core Database Schema

As a developer,
I want to define the core database schema in Supabase,
So that all necessary tables and relationships exist for the application.

**Acceptance Criteria:**

**Given** Supabase is connected
**When** I create the database migration
**Then** `users` table exists with profile fields
**And** `courses` table exists with metadata
**And** `sections` table exists linked to courses
**And** `lessons` table exists linked to sections
**And** `screens` table exists with JSONB `content` column containing stable IDs
**And** `user_progress` table tracks lesson completion with `failed_exercises` JSONB
**And** `user_answers` table stores individual answer attempts with screen_id references
**And** `user_streaks` table tracks daily practice
**And** `homework_templates` and `user_homework` tables for practice assignments
**And** Row Level Security (RLS) policies are enabled on all tables
**And** Database naming follows `snake_case` convention (tables plural, columns singular)

**Prerequisites:** Story 1.3 (Supabase connection)

**Technical Notes:** Create migration in `supabase/migrations/00001_initial_schema.sql`. The `screens.content` column uses JSONB with stable IDs for questions and options (e.g., `opt_a`, `opt_b`) to enable analytics and adaptive learning. Foreign keys follow `{singular_table}_id` pattern. Indexes follow `idx_{table}_{column}` pattern. Create Edge Functions for content bundling (`get-section-bundle`) and streak calculation (`calculate-streak`).

---

### Story 1.5: Set Up Routing with Expo Router

As a developer,
I want to implement routing using Expo Router with auth guards,
So that navigation between screens is set up with proper authentication flow.

**Acceptance Criteria:**

**Given** the project has Tamagui and Zustand configured
**When** I configure Expo Router
**Then** File-based routing is working with app directory structure
**And** Root layout (`_layout.tsx`) wraps all routes with TamaguiProvider and QueryClientProvider
**And** Route groups exist: `(auth)/` for login/signup, `(tabs)/` for main authenticated shell
**And** Auth guard redirects unauthenticated users to `(auth)/login`
**And** Tab navigation is configured in `(tabs)/_layout.tsx`
**And** Routes include: `(tabs)/index.tsx` (dashboard), `(tabs)/lessons/index.tsx`, `(tabs)/lessons/[id].tsx`, `(tabs)/course/[courseId].tsx`, `(tabs)/lesson/[lessonId].tsx`, `(tabs)/practice.tsx`, `(tabs)/profile.tsx`
**And** Navigation works on both web and native

**Prerequisites:** Story 1.2 (Tamagui), Story 1.3 (Zustand stores)

**Technical Notes:** Create `app/` directory with `_layout.tsx`, `(auth)/_layout.tsx`, `(tabs)/_layout.tsx`. Use `useAuthStore` to check session on app load and redirect accordingly. Configure `app.json` for deep linking. All interactive elements must have `data-testid` attributes for E2E testing.

---

### Story 1.6: Configure PWA and Cloudflare Pages

As a developer,
I want to set up Progressive Web App capabilities and Cloudflare Pages hosting,
So that users can install the app, access it offline, and have fast global delivery.

**Acceptance Criteria:**

**Given** the web build is working
**When** I configure PWA and hosting settings
**Then** `public/manifest.json` is created with app metadata and Sunset Coral theme
**And** Service worker is registered for offline support
**And** App icons are configured for all sizes (192x192, 512x512)
**And** `public/_headers` file is created for Cloudflare Pages custom headers
**And** Cache-Control headers are configured for static assets
**And** Security headers (CSP, X-Frame-Options) are defined
**And** "Add to Home Screen" prompt works on mobile browsers
**And** Lighthouse PWA audit shows installability

**Prerequisites:** Story 1.1 (project initialization)

**Technical Notes:** Create `public/manifest.json` with app name, icons, `theme_color: #FF6B6B` (Sunset Coral). Create `public/_headers` file for Cloudflare Pages with security headers and cache policies. Configure service worker with `workbox`. Set up `_headers` entries for `/assets/*` (long cache), `/` (no-cache for HTML). Add CSP header allowing Supabase domains.

---

### Story 1.7: Set Up CI/CD Pipeline with GitHub Actions

As a developer,
I want to configure CI/CD with GitHub Actions and Playwright E2E testing,
So that I can deploy updates reliably with automated quality gates.

**Acceptance Criteria:**

**Given** the project is functional locally
**When** I set up CI/CD pipeline
**Then** `.github/workflows/ci.yml` runs lint, type-check, and unit tests on PR
**And** `.github/workflows/e2e.yml` runs Playwright E2E tests on PR
**And** Cloudflare Pages is configured for automatic deployments
**And** Preview deployments are created for each PR
**And** Environment-specific configurations exist (dev, prod)
**And** Build process completes in under 5 minutes
**And** All tests pass before merge is allowed

**Prerequisites:** Story 1.6 (PWA configuration)

**Technical Notes:** Create `.github/workflows/ci.yml` with steps: checkout, install, lint, type-check, test. Create `.github/workflows/e2e.yml` with Playwright setup: `npx expo export --platform web`, `npx playwright test`. Configure Playwright in `/e2e/playwright.config.ts` for `chromium` and `Mobile Safari`. Set up Cloudflare Pages project with build command `npm run build:web` and output directory `dist`. Add `data-testid` convention enforcement in tests.

---

### Story 1.8: Add Frontend i18n Plumbing (English-Only)

As a developer,
I want to add lightweight i18n support for UI copy with an English baseline,
So that the app is translation-ready without over-engineering while we are English-only.

**Acceptance Criteria:**

**Given** the app has an Expo Router root layout
**When** i18n is set up
**Then** an i18n provider is initialized at app startup (web + native)
**And** the default locale is `en` with no in-app language switch UI (for now)
**And** a translation resource file exists for `en` and is the single source of UI copy strings
**And** UI chrome strings (buttons/labels/errors/placeholders) are retrieved via `t('...')` (no new hardcoded UI copy)
**And** at least these existing screens/components are migrated to `t('...')`: `(auth)/login`, `(auth)/signup`, `(auth)/onboarding`, `components/ui/EmptyState`, `components/ui/Spinner`
**And** unit/E2E tests continue to assert English text where needed

**Prerequisites:** Story 1.5 (routing)

**Technical Notes:** Prefer a simple, widely-supported setup (`i18next` + `react-i18next`) with a single `en` namespace/file to start. Keep locale selection hardcoded to `en` initially; later, integrate device locale detection and a settings toggle. Do not change the database schema as part of this story; DB content remains canonical English until translation tables and localized read surfaces are introduced.

---

## Epic 2: User Authentication & Onboarding

**Goal:** Enable users to create accounts, log in securely, and understand eql's behavior change philosophy before starting their learning journey. This epic establishes authentication flows and communicates the long-term practice approach.

### Story 2.1: Implement Sign Up Flow with Supabase Auth

As a new user,
I want to create an account with email and password,
So that I can save my progress and access the app across sessions.

**Acceptance Criteria:**

**Given** I am on the signup screen
**When** I enter valid email and password (minimum 8 characters)
**Then** Supabase Auth creates my account
**And** I receive an email verification link (optional for MVP, can be enabled later)
**And** I am automatically logged in after signup
**And** My user record is created in the database
**And** I am redirected to the dashboard

**Prerequisites:** Story 1.3 (Supabase connection), Story 1.5 (routing)

**Technical Notes:** Use `supabase.auth.signUp()`. Handle validation errors (duplicate email, weak password). Create user profile in `users` table via database trigger or RLS policy. Store session in secure storage. Design signup form with Tamagui components (email input, password input with visibility toggle, submit button).

---

### Story 2.2: Implement Login Flow with Session Persistence

As a returning user,
I want to log in with my email and password,
So that I can access my progress and continue learning.

**Acceptance Criteria:**

**Given** I am on the login screen
**When** I enter correct email and password
**Then** Supabase Auth authenticates me
**And** My session is persisted for 30 days
**And** I am redirected to the dashboard
**And** Invalid credentials show clear error message ("Invalid email or password")
**And** Session automatically refreshes on app reopen within 30 days

**Prerequisites:** Story 2.1 (signup flow)

**Technical Notes:** Use `supabase.auth.signInWithPassword()`. Store session token in AsyncStorage/SecureStore. Implement auto-refresh with `supabase.auth.onAuthStateChange()`. Handle network errors gracefully. Design login form with "Forgot password?" link (future feature).

---

### Story 2.3: Implement Authentication State Management

As a developer,
I want centralized authentication state management,
So that the app knows whether user is logged in across all screens.

**Acceptance Criteria:**

**Given** the app initializes
**When** I check authentication state
**Then** Auth context provides current user or null
**And** Protected routes redirect to login if not authenticated
**And** Auth routes redirect to dashboard if already authenticated
**And** Session restore happens automatically on app launch
**And** Logout clears session and redirects to login

**Prerequisites:** Story 2.2 (login flow), Story 1.5 (routing)

**Technical Notes:** Create `AuthContext` with React Context API. Provide `useAuth()` hook. Implement auth guards for route groups. Handle loading states during session check. Add logout function clearing Supabase session and local storage.

---

### Story 2.6: Implement Logout Functionality

As a user,
I want to log out of my account,
So that I can secure my progress on shared devices.

**Acceptance Criteria:**

**Given** I am logged in
**When** I tap the logout button in settings
**Then** My Supabase session is cleared
**And** Local storage is cleared
**And** I am redirected to the login screen
**And** Re-authentication is required to access content

**Prerequisites:** Story 2.3 (auth state management)

**Technical Notes:** Add logout button to settings screen (future epic). Call `supabase.auth.signOut()`. Clear AsyncStorage/SecureStore. Use auth context to update global state. Confirm logout with dialog to prevent accidental logouts.

---

### Story 2.7: Unify Authentication Screen with OAuth Providers

As a user,
I want a single authentication screen with OAuth provider options,
So that I can sign up or log in seamlessly without distinguishing between the two flows.

**Acceptance Criteria:**

**Given** I am on the authentication screen
**When** I view the available options
**Then** I see "Continue with Google" button
**And** I may see "Continue with Apple" button if enabled (currently disabled)
**And** There is no separate "Sign Up" vs "Login" distinction

**Given** I tap an OAuth provider button
**When** I complete the OAuth flow
**Then** I am authenticated regardless of whether it's my first time or returning
**And** My user record is created automatically if it's my first login
**And** I am redirected to the dashboard
**And** My session persists for subsequent visits

**Given** I have never used the app before
**When** I complete OAuth sign-in
**Then** My account is created automatically
**And** I proceed to onboarding (if implemented) or dashboard

**Given** I am a returning user
**When** I complete OAuth sign-in
**Then** I am logged in with my existing account
**And** I proceed directly to the dashboard

**Prerequisites:** Story 1.3 (Supabase connection), Story 1.5 (routing)


---

## Epic 3: Lesson Engine & Content Delivery

**Goal:** Deliver the core learning experience where users complete interactive lessons with multiple exercise types (multiple choice, ordering, matching) in a screen-by-screen flow. This epic implements the atomic lesson system with adaptive repetition for failed exercises.

### Story 3.1: Implement Lesson Screen Navigation System

As a user,
I want to navigate through lesson screens sequentially,
So that I can progress through content in a structured flow.

**Acceptance Criteria:**

**Given** I am starting a lesson
**When** I load the lesson view
**Then** The first screen of the lesson is displayed
**And** Screen progress indicator shows current position (e.g., "3 of 12")
**And** A "Next" button is available to advance to next screen
**And** The "Next" button is disabled until current screen requirements are met
**And** There is no "Back" button (lessons are forward-only)
**And** An exit button warns that progress will be lost

**Prerequisites:** Story 1.4 (database schema), Story 1.5 (routing)

**Technical Notes:** Create `(app)/lesson/[id].tsx` route. Fetch lesson and all screens from `lessons` and `lesson_screens` tables ordered by sequence. Implement state management for current screen index. Track screen completion conditions (info screens auto-complete, exercises require interaction). Handle lesson abandonment (show confirmation dialog on exit).

---

### Story 3.2: Render Information Screens

As a user,
I want to read informational content screens within lessons,
So that I can learn concepts before practicing them.

**Acceptance Criteria:**

**Given** the current screen is type "info"
**When** the screen loads
**Then** The title and body text are displayed with proper formatting
**And** Images are shown if included in content
**And** Text is readable with appropriate spacing and typography
**And** "Next" button is immediately enabled (no interaction required)
**And** Content is responsive for mobile and web viewports

**Prerequisites:** Story 3.1 (navigation system)

**Technical Notes:** Parse screen content JSON from database. Support markdown formatting in text. Handle optional images with lazy loading. Use Tamagui Text and Image components. Support content schema: `{type: "info", title: string, body: string, image?: string}`.

---

### Story 3.3: Implement Multiple Choice Exercise (Single Answer)

As a user,
I want to answer single-selection multiple choice questions,
So that I can practice identifying correct concepts.

**Acceptance Criteria:**

**Given** the current screen is type "multiple_choice_single"
**When** the screen loads
**Then** The question text is displayed clearly
**And** All answer options are shown as selectable buttons
**And** Only one option can be selected at a time
**And** Selected option is visually highlighted
**And** "Next" button is enabled only after an option is selected
**And** No immediate feedback is shown (correctness revealed later)

**Prerequisites:** Story 3.1 (navigation system)

**Technical Notes:** Parse content schema: `{type: "multiple_choice_single", question: string, options: string[], correctIndex: number}`. Store user selection in component state. Track answer in session for validation step (Story 3.7). Use Tamagui RadioGroup or custom Button group.

---

### Story 3.4: Implement Multiple Choice Exercise (Multiple Answers)

As a user,
I want to select multiple correct answers from a list,
So that I can practice identifying all applicable concepts.

**Acceptance Criteria:**

**Given** the current screen is type "multiple_choice_multiple"
**When** the screen loads
**Then** The question text is displayed clearly
**And** All answer options are shown with checkboxes
**And** Multiple options can be selected simultaneously
**And** Selected options are visually highlighted
**And** "Next" button is enabled after at least one option is selected
**And** No immediate feedback is shown (correctness revealed later)

**Prerequisites:** Story 3.1 (navigation system)

**Technical Notes:** Parse content schema: `{type: "multiple_choice_multiple", question: string, options: string[], correctIndices: number[]}`. Store user selections as array in component state. Track answers for validation. Use Tamagui Checkbox components.

---

### Story 3.5: Implement Ordering Exercise

As a user,
I want to arrange items in the correct sequence,
So that I can practice understanding process flows and chronology.

**Acceptance Criteria:**

**Given** the current screen is type "ordering"
**When** the screen loads
**Then** The instruction text is displayed (e.g., "Arrange these steps in order")
**And** All items are shown in randomized order
**And** Items can be reordered via drag-and-drop or up/down buttons
**And** Current order is visually clear with numbering
**And** "Next" button is enabled once items have been reordered
**And** No immediate feedback is shown (correctness revealed later)

**Prerequisites:** Story 3.1 (navigation system)

**Technical Notes:** Parse content schema: `{type: "ordering", instruction: string, items: string[], correctOrder: number[]}`. Implement drag-and-drop with `react-native-draggable-flatlist` or similar. Store user's final order as array. For web, use HTML5 drag-and-drop or click-based reordering. Track answer for validation.

---

### Story 3.6: Implement Matching Exercise

As a user,
I want to match items from two columns,
So that I can practice connecting related concepts.

**Acceptance Criteria:**

**Given** the current screen is type "matching"
**When** the screen loads
**Then** The instruction text is displayed (e.g., "Match each term to its definition")
**And** Left column items are displayed in fixed order
**And** Right column items are displayed in randomized order
**And** User can tap/click items to create pairs
**And** Matched pairs are visually connected (lines or color coding)
**And** Pairs can be unmatched and rematched
**And** "Next" button is enabled when all items are matched
**And** No immediate feedback is shown (correctness revealed later)

**Prerequisites:** Story 3.1 (navigation system)

**Technical Notes:** Parse content schema: `{type: "matching", instruction: string, leftItems: string[], rightItems: string[], correctPairs: [number, number][]}`. Implement matching UI with tap-to-pair interaction. Use lines or color coding to show connections. Store user's pairs as array. Track answer for validation.

---

### Story 3.7: Validate Exercises and Show Immediate Feedback

As a user,
I want to see if my answer was correct after submitting,
So that I understand my mistakes and learn from them.

**Acceptance Criteria:**

**Given** I have completed an exercise screen and tapped "Next"
**When** validation occurs
**Then** Correct answer is indicated with green checkmark and positive message
**And** Incorrect answer is indicated with red X and gentle message
**And** For incorrect answers, the correct answer is highlighted
**And** "Continue" button appears to proceed to next screen
**And** My answer (correct or incorrect) is recorded for progress tracking
**And** Failed exercise is flagged for later adaptive repetition

**Prerequisites:** Story 3.3, 3.4, 3.5, 3.6 (all exercise types)

**Technical Notes:** Add validation step after exercise submission. Compare user answer with correct answer from content schema. Show feedback overlay with appropriate styling. Track failed exercises by inserting into `user_progress.failed_exercises` JSON column. Update UI to show "Continue" instead of "Next" after validation.

---

### Story 3.8: Track Lesson Completion and Progress

As a user,
I want my lesson completion to be saved,
So that my progress is recorded and I unlock the next lesson.

**Acceptance Criteria:**

**Given** I complete the final screen of a lesson
**When** I tap "Finish Lesson"
**Then** Lesson completion is saved to database with timestamp
**And** My overall course progress percentage updates
**And** The next lesson in sequence becomes unlocked
**And** I am redirected to the dashboard with success message
**And** Completion is reflected immediately in UI

**Prerequisites:** Story 3.1 (navigation), Story 3.7 (exercise validation)

**Technical Notes:** Insert record into `user_progress` table with `user_id`, `lesson_id`, `completed_at`, `failed_exercises` (JSON array of screen IDs). Calculate progress percentage as completed lessons / total lessons in course. Update `sections` table to unlock next lesson. Show success toast/modal. Redirect to dashboard route.

---

### Story 3.9: Handle Lesson Abandonment and Restart

As a user,
I want to restart an abandoned lesson from the beginning,
So that I can complete lessons I previously exited.

**Acceptance Criteria:**

**Given** I exited a lesson mid-way previously
**When** I tap on the same lesson again
**Then** The lesson starts from screen 1 (not where I left off)
**And** Previous partial progress is discarded
**And** No partial completion is recorded in the database
**And** All exercise answers are reset

**Prerequisites:** Story 3.1 (navigation), Story 3.8 (completion tracking)

**Technical Notes:** Check `user_progress` for completion record. If lesson has no completion record, always start from screen 1. Clear any session storage when lesson is initiated. Do NOT save partial progress during lesson. Only write to database on full lesson completion.

---

### Story 3.10: Implement Adaptive Exercise Repetition Queue

As a user,
I want failed exercises to reappear in future lessons,
So that I can master concepts I struggled with.

**Acceptance Criteria:**

**Given** I have completed lessons with some failed exercises
**When** I start a new lesson
**Then** 1-2 previously failed exercises are injected into the lesson flow
**And** Repeated exercises appear at natural break points (not back-to-back)
**And** Successfully completing repeated exercises removes them from retry queue
**And** Failing repeated exercises again keeps them in queue for next lesson
**And** Adaptive exercises are clearly marked as "Practice" or "Review"

**Prerequisites:** Story 3.7 (failed exercise tracking), Story 3.8 (completion tracking)

**Technical Notes:** Query DB (table user_exercise_mistakes) to get retry queue. Select 1-2 exercises randomly from queue for current lesson. Insert them into screen flow at positions 1/3 and 2/3 through lesson. Track retry attempts and mark `is_last_correct` true on successful completion. Make sure we use a table index to speed up fetching mistakes only (most likely user_id+is_last_correct, but topic should be revisited/analyzed).
Limit to max 2 reviews per lesson to avoid overwhelming user.
Add visual indicator for review exercises: show text "Recap past mistake" on top, below the progress line, using these styles:
```
    /* TODO use theme tokens instead of nubmers; the color is terracotta */ 
    font-size: 0.8125rem;
    color: var(--color-accent);
    margin-bottom: var(8px); 
    margin-top: -12px;
```

---

## Epic 4: Progress, Navigation & Engagement

**Goal:** Keep users motivated and engaged through visual progress tracking, streak mechanics, milestone celebrations, and daily notifications. This epic enables users to navigate their learning journey and maintain consistent practice habits.

### Story 4.1: Build Dashboard with Progress Overview

As a user,
I want to see my learning status at a glance on the dashboard,
So that I understand where I am in my journey and what to do next.

**Acceptance Criteria:**

**Given** I am logged in and on the dashboard
**When** the dashboard loads
**Then** My current course and section are displayed
**And** Current streak count is shown prominently
**And** Active homework practice is displayed (if any)
**And** A "Continue Learning" button shows next incomplete lesson
**And** Overall course progress percentage is visible
**And** The UI is clean and uncluttered

**Prerequisites:** Story 1.5 (routing), Story 3.8 (lesson completion tracking)

**Technical Notes:** Dashboard is implemented at `app/(tabs)/index.tsx`. Query `user_lesson_progress` to calculate completion stats. Fetch `user_streaks` for current streak. Query `user_practice` joined to `practice_options` for active practice. Use Tamagui Card/Stack primitives plus domain components (DashboardHero, PracticeCard, ProgressFooter). "Continue Learning" navigates to `app/(tabs)/lessons/index.tsx`.

---

### Story 4.2: Implement Course Navigation Map

As a user,
I want to browse the course structure and see my progress,
So that I understand the learning path and what's ahead.

**Acceptance Criteria:**

**Given** I am viewing the course navigation
**When** I scroll through sections and lessons
**Then** All sections are displayed in order
**And** Each section shows its lessons in sequence
**And** Completed lessons have checkmark icons
**And** Current lesson is highlighted
**And** Future locked lessons are visible but disabled
**And** Completion percentage is shown per section
**And** I can tap completed lessons to review them

**Prerequisites:** Story 1.4 (database schema), Story 3.8 (completion tracking)

**Technical Notes:** Create `(app)/course/[id].tsx` route. Query `courses`, `sections`, `lessons` with joins. Query `user_lesson_progress` to determine completion state. Render accordion or scrollable list. Use visual indicators (icons, colors) for states: complete, current, locked. Calculate per-section completion as completed lessons / total lessons. Enable navigation to completed lessons (Story 3.1).

---

### Story 4.3: Implement Daily Streak Tracking

As a user,
I want to track and celebrate my consecutive days of practice,
So that I stay motivated to practice daily.

**Acceptance Criteria:**

**Given** I complete a lesson
**When** the lesson completion is recorded
**Then** My streak increments if I completed ≥1 lesson today
**And** Streak is maintained if I practiced yesterday
**And** Streak resets to 1 if I missed yesterday
**And** Current streak is visible on dashboard
**And** Longest streak ever is also tracked
**And** Streak updates happen immediately after lesson completion

**Prerequisites:** Story 3.8 (lesson completion tracking), Story 1.4 (database schema)

**Technical Notes:** Update `user_streaks` table on lesson completion. Compare `last_lesson_date` with today. If same day, no increment. If yesterday, increment `current_streak`. If gap >1 day, reset to 1. Track `longest_streak` as max(current, longest). Use date comparison in user's timezone. Update streak within same transaction as lesson completion.

---

### Story 4.4: Celebrate Milestone Achievements

As a user,
I want to be celebrated when I reach streak milestones,
So that my effort feels recognized and rewarding.

**Acceptance Criteria:**

**Given** I reach a streak milestone (7, 14, 30, 60, 90 days)
**When** the milestone is detected
**Then** A congratulatory modal appears with celebratory message
**And** A visual badge is awarded and saved to my profile
**And** The badge is visible in my achievements section
**And** The modal includes encouraging text specific to the milestone
**And** I can dismiss the modal to continue

**Prerequisites:** Story 4.3 (streak tracking)

**Technical Notes:** Check streak value after increment. If streak equals milestone value (7, 14, 30, 60, 90), show modal. Create `milestones` table or JSON column in `users` for earned badges. Store milestone achievements with date earned. Design celebratory modal with animation (confetti or simple fade-in). Create achievements screen to display all earned badges.

---

### Story 4.5: Implement Push Notification System

As a user,
I want to receive daily reminders at my preferred time,
So that I maintain my practice habit.

**Acceptance Criteria:**

**Given** I have set a notification time preference
**When** the scheduled time arrives
**Then** I receive a push notification (web/PWA notification)
**And** Notification includes encouraging message (varied daily)
**And** Tapping notification opens app to dashboard
**And** Notification shows even if app is closed (PWA capability)
**And** Notification does not send if I already completed a lesson today

**Prerequisites:** Story 6.4 (notification preferences - deferred), Story 4.1 (dashboard)

**Technical Notes:** Use Web Push API for PWA notifications. Schedule notifications via service worker or scheduled function (Supabase Edge Functions). Check `user_streaks.last_lesson_date` before sending - skip if already practiced today. Rotate notification messages for variety. Store notification permission state. Handle notification click to navigate to app. Configure notification badge icon.

---

### Story 4.6: Allow Notification Time Adjustment

As a user,
I want to change my notification time in settings,
So that reminders arrive when I'm most available.

**Acceptance Criteria:**

**Given** I am in settings
**When** I adjust my notification time
**Then** The new time is saved to my user profile
**And** Future notifications arrive at the new time
**And** Changes take effect immediately (no delay until next day)
**And** I can also disable notifications entirely
**And** Re-enabling notifications prompts permission request if needed

**Prerequisites:** Story 6.4 (notification preferences - deferred), Story 4.5 (notification system)

**Technical Notes:** Create `(app)/settings.tsx` route. Add time picker for notification preference. Update `users.notification_time` column. Add `notifications_enabled` boolean column. When changed, cancel existing scheduled notifications and reschedule at new time. Use Tamagui Switch for enable/disable toggle.

---

### Story 4.7: Display Section Completion Progress

As a user,
I want to see my progress within each section,
So that I know how close I am to finishing a section.

**Acceptance Criteria:**

**Given** I am viewing a section in the course navigation
**When** I see the section details
**Then** A progress bar shows percentage complete
**And** Text displays "X of Y lessons complete"
**And** Progress updates immediately after completing lessons
**And** Completed sections have a special visual indicator

**Prerequisites:** Story 4.2 (course navigation), Story 3.8 (completion tracking)

**Technical Notes:** Query `user_progress` joined with `lessons` filtered by `section_id`. Calculate completion as COUNT(completed) / COUNT(total). Render progress bar with Tamagui Progress component. Show completed sections with distinct color or badge. Update progress bar in real-time using state management after returning from lesson.

---

### Story 4.8: Implement Quick Lesson Access

As a user,
I want quick access to my next lesson from the dashboard,
So that I can start practicing immediately without navigation.

**Acceptance Criteria:**

**Given** I am on the dashboard
**When** I tap the "Continue Learning" button
**Then** I am taken directly to the next incomplete lesson
**And** The next lesson is determined by course sequence
**And** If all lessons are complete, I see a completion message
**And** The button is prominent and easy to find
**And** Loading states are shown during navigation

**Prerequisites:** Story 4.1 (dashboard), Story 3.1 (lesson navigation)

**Technical Notes:** Query `lessons` ordered by sequence. Find first lesson without matching `user_progress` record. Navigate to `(app)/lesson/[id]` route. If no incomplete lessons, show completion modal with celebration. Style button prominently with Tamagui Button component. Add loading spinner during query.

---

### Story 4.9: Show Recent Activity Feed

As a user,
I want to see my recent learning activity,
So that I can review what I've recently accomplished.

**Acceptance Criteria:**

**Given** I am on the dashboard or profile screen
**When** I view my activity feed
**Then** I see a list of recently completed lessons with timestamps
**And** Each entry shows lesson title and completion date
**And** Feed shows last 7 days of activity
**And** Days with no activity are indicated
**And** Feed updates immediately after lesson completion

**Prerequisites:** Story 3.8 (completion tracking), Story 4.1 (dashboard)

**Technical Notes:** Query `user_progress` ordered by `completed_at DESC` with limit 20. Join with `lessons` to get titles. Group by date for daily summary. Use Tamagui YStack for vertical list. Show relative timestamps ("Today", "Yesterday", "3 days ago"). Add empty state for new users.

---

### Story 4.10: Implement Lesson Review Mode

As a user,
I want to revisit completed lessons to refresh my memory,
So that I can reinforce concepts without affecting my progress.

**Acceptance Criteria:**

**Given** I tap a completed lesson in the course navigation
**When** the lesson opens in review mode
**Then** A "Review" badge is shown at the top
**And** All screens and exercises are available
**And** Exercise answers are still validated with feedback
**And** Completion is NOT recorded again
**And** Exercises do NOT add to failed exercise queue
**And** I can exit review mode anytime

**Prerequisites:** Story 4.2 (course navigation), Story 3.1 (lesson navigation)

**Technical Notes:** Add `reviewMode` query parameter to lesson route. Check if lesson already has `user_progress` record before allowing review. Show "Review Mode" banner at top. Skip database writes for progress and failed exercises. Disable streak updates. Allow free navigation without completion requirements. Add "Exit Review" button.

---

## Epic 5: Real-World Practice & Homework

**Goal:** Bridge in-app learning to real-life behavior change by enabling users to select, track, and self-report homework practices that apply learned skills in daily conversations. This epic closes the loop between theory and real-world application.

### Story 5.1: Generate Homework Options After Lesson Completion

As a user,
I want to be offered relevant homework practices after completing a lesson,
So that I can choose a real-world practice to apply what I learned.

**Acceptance Criteria:**

**Given** I just completed a lesson
**When** I reach the lesson completion screen
**Then** I am shown 2-3 homework practice options
**And** Each option is tied to skills covered in the lesson
**And** Options are described in clear, actionable terms (1-2 sentences)
**And** I can select one practice to activate
**And** I can skip homework selection and go straight to dashboard
**And** Selected homework is saved with timestamp

**Prerequisites:** Story 3.8 (lesson completion tracking), Story 1.4 (database schema)

**Technical Notes:** Create homework options library in database or JSON config. Link homework templates to lessons via tags/skills. Show selection modal after lesson completion. Insert selected homework into `homework` table with `user_id`, `lesson_id`, `description`, `selected_at`, `completed_count: 0`. Design modal with radio buttons or cards for selection. Allow "Skip for now" option.

---

### Story 5.2: Display Active Homework on Dashboard

As a user,
I want to see my current homework practice on the dashboard,
So that I'm reminded of what to practice in my daily life.

**Acceptance Criteria:**

**Given** I have selected a homework practice
**When** I view the dashboard
**Then** My active homework is displayed in a dedicated card/section
**And** The practice description is clearly visible
**And** I can tap to view more details and examples
**And** A "Mark as Practiced" button is easily accessible
**And** If no homework is active, the section shows "Complete a lesson to get homework"

**Prerequisites:** Story 4.1 (dashboard), Story 5.1 (homework selection)

**Technical Notes:** Query `homework` table for user's most recent active homework (order by `selected_at DESC`, limit 1). Display in Tamagui Card on dashboard. Make card tappable to expand details. Show empty state if no homework exists. Consider showing completion count if >0.

---

### Story 5.3: View Homework Practice Details and Examples

As a user,
I want to see detailed guidance and examples for my homework practice,
So that I understand how to apply it in real conversations.

**Acceptance Criteria:**

**Given** I tap on my active homework
**When** the homework detail screen opens
**Then** I see the full practice description
**And** 2-3 example scenarios are shown
**And** Examples are realistic and relevant to personal relationships
**And** Tips for successful practice are included
**And** A "Mark as Practiced" button is available
**And** I can navigate back to dashboard

**Prerequisites:** Story 5.2 (homework display)

**Technical Notes:** Create `(app)/homework/[id].tsx` route or modal. Store examples in homework template data. Use Tamagui Accordion or expandable sections for examples. Include actionable tips ("Try this during your morning coffee", "Notice when someone expresses frustration"). Style examples distinctly from main description.

---

### Story 5.4: Self-Report Homework Completion

As a user,
I want to mark when I practiced my homework in real life,
So that I can track my real-world application.

**Acceptance Criteria:**

**Given** I have an active homework practice
**When** I tap "Mark as Practiced"
**Then** A simple confirmation appears ("Great! Keep it up")
**And** The completion count increments by 1
**And** The timestamp of this practice is recorded
**And** I can mark multiple completions per day
**And** The updated count is visible on dashboard
**And** No complex forms or friction - just one tap

**Prerequisites:** Story 5.2 (homework display), Story 5.3 (homework details)

**Technical Notes:** Increment `homework.completed_count` in database. Optionally store individual practice events in separate table if detailed tracking needed. Show toast notification on completion. Update UI optimistically before database confirmation. Consider adding celebratory micro-animation on tap.

---

### Story 5.5: Track Homework Practice History

As a user,
I want to see how many times I've practiced my current homework,
So that I can see my consistency in real-world application.

**Acceptance Criteria:**

**Given** I have marked homework as practiced multiple times
**When** I view my homework details
**Then** Total practice count is displayed prominently
**And** Recent practice dates are shown (last 7 days)
**And** Visual indicator shows practice frequency (e.g., "3 times this week")
**And** Empty state shows encouragement if never practiced

**Prerequisites:** Story 5.4 (homework completion)

**Technical Notes:** Display `homework.completed_count` prominently. If storing individual practice events, query recent entries. Show simple stats without overwhelming user. Use encouraging language ("Practiced 5 times - you're building the habit!"). Consider simple bar chart or dots for visual representation.

---

### Story 5.6: Replace Active Homework with New Practice

As a user,
I want to select a new homework practice,
So that I can work on different skills over time.

**Acceptance Criteria:**

**Given** I have an active homework practice
**When** I complete another lesson
**Then** I am offered new homework options related to the new lesson
**And** Selecting new homework deactivates the previous one
**And** Previous homework and its completion count are archived
**And** I can still view archived homework history
**And** Only one homework can be active at a time

**Prerequisites:** Story 5.1 (homework selection), Story 5.4 (completion tracking)

**Technical Notes:** Mark previous homework as `archived: true` or `active: false` when new homework selected. Keep completion data intact. Query active homework with `WHERE active = true`. Create homework history view showing past practices with completion counts. Enforce one active homework per user via database constraint or application logic.

---

### Story 5.7: Show Weekly Homework Summary

As a user,
I want to see a weekly summary of my homework practice,
So that I can reflect on my real-world application consistency.

**Acceptance Criteria:**

**Given** I have practiced homework during the week
**When** I view my profile or dashboard
**Then** A weekly summary shows homework completion rate
**And** Summary displays practices completed this week
**And** Comparison to previous week is shown (optional for MVP)
**And** Encouraging message is displayed based on performance
**And** Summary resets each week (Monday or user's chosen start day)

**Prerequisites:** Story 5.4 (homework completion tracking)

**Technical Notes:** Query homework practice events from last 7 days. Calculate total completions. Show in dashboard widget or profile section. Use relative dates for "this week" vs "last week". Display encouraging messages: "Great week!", "Keep building momentum", "Every practice counts". Consider using Supabase functions for week-over-week calculations.

---

### Story 5.8: View Homework Practice Archive

As a user,
I want to see my past homework practices and how much I practiced each,
So that I can review my journey and see which skills I've worked on.

**Acceptance Criteria:**

**Given** I have completed multiple lessons and selected different homework practices
**When** I view my homework archive
**Then** All past homework practices are listed chronologically
**And** Each entry shows the practice description and completion count
**And** Date range for each practice is shown (selected date to deactivated date)
**And** I can tap to see full details of archived homework
**And** Archive is accessible from profile or settings

**Prerequisites:** Story 5.6 (homework replacement)

**Technical Notes:** Create `(app)/homework/archive.tsx` route. Query `homework` table with `WHERE active = false` or `archived = true`. Order by `selected_at DESC`. Display in list with Tamagui Card components. Show `completed_count` and date range. Make archive read-only - no editing past homework.

---

### Story 5.9: Suggest Homework Based on Recent Lessons

As a developer,
I want homework suggestions to intelligently match recent lesson topics,
So that users receive relevant real-world practices.

**Acceptance Criteria:**

**Given** a user completes a lesson
**When** homework options are generated
**Then** Options are filtered by skills covered in the lesson
**And** Options match the lesson's skill tags or topics
**And** If no exact matches exist, related homework is suggested
**And** Variety is maintained (avoid suggesting same homework repeatedly)
**And** Each option is distinct and not redundant

**Prerequisites:** Story 5.1 (homework selection), Story 6.7 (content management)

**Technical Notes:** Add `skill_tags` to lessons table (e.g., ["active_listening", "empathy", "feelings"]). Add matching tags to homework templates. Query homework templates matching lesson tags. Implement randomization within matched set to avoid repetition. Fallback to general homework if no matches. Store suggestion algorithm in reusable function.

---

### Story 5.10: Encourage Homework Practice via Notifications

As a user,
I want occasional reminders to practice my active homework,
So that I stay engaged with real-world application.

**Acceptance Criteria:**

**Given** I have an active homework practice
**When** my daily notification time arrives
**Then** The notification mentions my current homework (varies with regular lesson reminders)
**And** Homework reminder appears ~50% of the time (not every day)
**And** Message encourages real-world practice ("Try your active listening practice today!")
**And** Tapping notification opens app to homework details
**And** Reminders stop if homework hasn't been practiced in 7+ days (avoid guilt)

**Prerequisites:** Story 4.5 (notification system), Story 5.2 (homework display)

**Technical Notes:** Extend notification logic to include homework context. Query active homework when scheduling notification. Alternate between lesson reminders and homework reminders. Include homework description snippet in notification text. Link notification deep link to `(app)/homework/[id]` route. Add logic to pause homework reminders after 7 days of inactivity.

---

## Epic 6: MVP Release Readiness & Final Touches

**Goal:** Ensure the MVP is stable, understandable, and presentable for a first beta release, without expanding core scope. This epic focuses on QA, polish, and explicitly deferred nice-to-haves.

### Story 6.1: Create MVP Release Smoke Test Checklist

As a product owner,
I want a lightweight smoke test checklist for the MVP,
So that each release can be validated quickly and consistently.

**Acceptance Criteria:**

**Given** a new MVP build is ready
**When** I run the smoke test checklist
**Then** I can validate the core flows in under 15 minutes
**And** The checklist covers at least: sign up, login, logout, lesson start/progress, basic navigation, offline/slow-network behavior
**And** Any failures are recorded with clear reproduction steps

**Prerequisites:** None

**Technical Notes:** Add a short, versioned checklist section under this story (or as a dedicated doc referenced here) with step-by-step actions and expected results. Prefer web + mobile browser coverage if possible (PWA + responsive).

---

### Story 6.2: Polish Loading, Empty, and Error States

As a user,
I want clear loading, empty, and error states across key screens,
So that the app feels reliable and understandable.

**Acceptance Criteria:**

**Given** I navigate through the core MVP screens
**When** data is loading, missing, or fails to load
**Then** I see a consistent loading UI (skeleton/spinner) with no layout jumps
**And** Empty states explain what to do next (not just "No data")
**And** Error states provide a retry action and a friendly explanation
**And** The app never shows raw error strings or stack traces to end users

**Prerequisites:** Core screens exist (Epic 2+)

**Technical Notes:** Standardize `LoadingSkeleton`, `Spinner`, and `EmptyState` usage. Ensure error boundaries and query error handling are consistent for both web and native targets.

---

### Story 6.3: Create Welcome/Onboarding Screen 

As a new user,
I want to understand eql's approach to behavior change,
So that I have realistic expectations about the long-term practice journey.

**Acceptance Criteria:**

**Given** I just signed up
**When** I reach the welcome screen
**Then** I see a concise explanation (30 seconds read) of the long-term practice philosophy
**And** The message emphasizes habit formation over quick wins
**And** Key points are visually highlighted: daily practice, weeks/months timeline, real-world application
**And** A "Start First Lesson" button is prominently displayed
**And** The design is calming and encouraging (not overwhelming)

**Prerequisites:** Story 2.1 (signup flow)

**Technical Notes:** Create `app/(auth)/onboarding.tsx` screen. Use Tamagui Card and Text components for content. Keep text concise (3-4 short paragraphs). Add simple illustration or icon. Button navigates to first lesson (Epic 3 dependency). Store onboarding completion in user profile to skip on subsequent logins. Mark this story as deferred unless explicitly pulled into the current MVP scope.

---

### Story 6.4: Set Up Notification Preferences During Onboarding

As a user,
I want to set my preferred notification time during onboarding,
So that daily reminders arrive when I'm most likely to practice.

**Acceptance Criteria:**

**Given** I am on the onboarding screen
**When** I select my preferred notification time
**Then** The time is saved to my user profile
**And** A permission prompt requests notification access (browser/device)
**And** If permission denied, I can still use the app
**And** I can skip this step and configure later in settings
**And** A time picker shows hour options in 12-hour format

**Prerequisites:** Story 6.3 (welcome screen - deferred)

**Technical Notes:** Use Tamagui Select or custom time picker. Save preference to `users` table (`notification_time` column). Request notification permission with browser Notification API. Handle permission states (granted, denied, default). Link to settings for future changes. Mark this story as deferred unless onboarding is pulled into MVP scope.

---

### Story 6.5: Delete Account and Associated Data

As a user,
I want to delete my account from the settings page,
So that my profile and associated data are removed when I request it.

**Acceptance Criteria:**

**Given** I am logged in
**When** I tap "Delete Account"
**Then** I must confirm the action before deletion proceeds
**And** If I cancel, no deletion occurs

**Given** I confirm deletion
**When** the deletion request completes
**Then** I am signed out and see a clear completion message

**Given** my account is deleted
**When** I attempt to log in again
**Then** I cannot access the account

**Prerequisites:** Settings page exists (Epic 2+)

**Technical Notes:** Implement server-side deletion/anonymization of user-linked records (profile, progress, homework) per policy, and ensure the client handles success/error states cleanly.

---

### Story 6.6: Set Up and Enable Login with Apple

As a user,
I want to sign up and log in with Apple,
So that I can access eql without creating a separate password.

**Acceptance Criteria:**

**Given** Apple login is enabled
**When** I view the authentication screen
**Then** I see a "Continue with Apple" option alongside other login methods

**Given** I complete Apple sign-in successfully
**When** the flow returns to the app
**Then** I am authenticated and routed into the app
**And** My session persists after app relaunch

**Given** Apple login is disabled or unavailable
**When** I view the authentication screen
**Then** Apple login is hidden or clearly unavailable without breaking other login methods

**Prerequisites:** Core auth flow exists (Epic 2)

**Technical Notes:** Configure Apple as an auth provider, wire up native + web flows as applicable, and gate the UI behind a single "Apple login enabled" switch so it can be disabled safely.

---

### Story 6.7: Create Lesson Content Management Interface

As a developer,
I want a way to load lesson content into the database,
So that beta users have lessons to complete.

**Acceptance Criteria:**

**Given** lesson content exists in JSON format
**When** I run the content seeding script
**Then** All courses, sections, lessons, and screens are inserted into database
**And** Screen content is validated against schema before insertion
**And** Lessons are properly ordered within sections
**And** Exercise correct answers are stored securely
**And** Seed script is idempotent (can run multiple times safely)

**Prerequisites:** Story 1.4 (database schema)

**Technical Notes:** Create `scripts/seed-content.ts` that reads JSON files from `content/` directory. Validate content schemas for all screen types. Use Supabase client to insert with proper foreign key relationships. Structure: `content/courses/course-1/section-1/lesson-1.json`. Include at least 3 lessons for MVP testing.

---

### Story 6.8: Optimize Lesson Loading Performance

As a user,
I want lessons to load quickly without delay,
So that I can start learning immediately.

**Acceptance Criteria:**

**Given** I tap to start a lesson
**When** the lesson screen loads
**Then** Initial screen appears in under 1 second
**And** All lesson screens are preloaded in background
**And** Images are lazy-loaded as screens approach
**And** Offline-completed lessons sync when connection restored
**And** Loading states are shown for slow connections

**Prerequisites:** Story 3.1 (navigation), Story 3.2 (info screens)

**Technical Notes:** Fetch all screens for lesson in single query. Use React Query or SWR for caching. Implement optimistic UI updates. Preload next 2-3 screens while user is on current screen. Use `react-native-fast-image` for image caching. Add service worker caching for web PWA. Show skeleton loaders during initial load.

---

## Epic Breakdown Summary

This epic breakdown decomposes the eql-ui PRD into 6 epics containing 50 implementation-ready user stories:

- **Epic 1: Project Foundation & Infrastructure** - 8 stories
- **Epic 2: User Authentication & Onboarding** - 4 stories
- **Epic 3: Lesson Engine & Content Delivery** - 10 stories
- **Epic 4: Progress, Navigation & Engagement** - 10 stories
- **Epic 5: Real-World Practice & Homework** - 10 stories
- **Epic 6: MVP Release Readiness & Final Touches** - 8 stories

All stories follow BDD-style acceptance criteria (Given/When/Then format), include prerequisite dependencies, and provide technical implementation guidance. Stories are vertically sliced, sequentially ordered, and sized for single-session completion by development agents.

**Next Steps:**
- Run `/bmad:bmm:workflows:architecture` to define technical architecture and system design decisions
- Run `/bmad:bmm:workflows:create-ux-design` to create detailed wireframes and user experience flows
- Begin implementation with Epic 1, Story 1.1

---

_For implementation: Use the `create-story` workflow to generate individual story implementation plans from this epic breakdown._