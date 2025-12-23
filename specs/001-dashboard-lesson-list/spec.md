# Feature Specification: Dashboard and Lesson List Screens

**Feature Branch**: `001-dashboard-lesson-list`
**Created**: 2025-12-21
**Status**: Draft
**Input**: User description: "I want to implement two screens: dashboard and the lesson list, where the user can select which lesson to start. They're both designed in @docs/design/design.html. Use @docs/epics.md as a partial reference, but note that it's quite out of date. In the scope of this task, we want to update @docs/epics.md too. From the dashboard (aka home, default screen), clicking the red hero ('continue learning') goes to the lesson list. You can go back clicking the back navigation button ('<' next to the course title). Part of the task is to seed the database with some test data."

## Clarifications

### Session 2025-12-21

- Q: When a user has no active practice items, what should the dashboard "Today's Practice" section display? → A: Show "Add Practice" button only (no practice item card)
- Q: When a user taps the START or REVIEW buttons on lesson cards (in the lesson list), where should they navigate? → A: Navigate to the lesson content/exercise screen for that specific lesson (ensure lesson screen has back navigation)
- Q: When a user has completed all available lessons in the course, how should the lesson list indicate there's no next lesson? → A: Display all lessons as "Completed" with REVIEW buttons available on all lessons including the last one
- Q: What is the interaction pattern for revealing lesson card buttons? → A: Click anywhere on card to expand and show CTA button (only one card expanded at a time; clicking expanded card outside CTA doesn't collapse; locked lessons don't expand)
- Q: On lesson cards (both dashboard hero card and lesson list cards), which field should be displayed as the main lesson description text? → A: Both "teaser text" and "description" are the same field; descriptions are short teaser-style text
- Q: When a user has a streak of 0 days (hasn't practiced yet or streak was broken), what should the dashboard footer display? → A: Hide streak display entirely until user has 1+ day streak

### Session 2025-12-22

- Q: Should the dashboard resolve the current lesson via `user_course_progress.current_lesson_id` (avoiding `user_lesson_progress` reads for the dashboard)? → A: Yes; dashboard uses `user_course_progress.current_lesson_id` for the current lesson
- Q: Should the local test data be moved out of migrations into `supabase/seed.sql` (local-only), keeping migrations for structural/schema changes only? → A: Yes; use `supabase/seed.sql` for local-only seed data and keep only schema changes in migrations

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Dashboard Overview (Priority: P1)

As a learner, I want to see my learning dashboard when I open the app, so that I understand where I am in my learning journey and can quickly continue my next lesson.

**Why this priority**: This is the entry point for all users and delivers immediate value by showing progress status and providing a clear call-to-action. Without this, users have no way to access the learning content.

**Independent Test**: Can be fully tested by launching the app and verifying that the dashboard displays with current lesson card, practice section, and footer stats. Delivers value by showing user their current learning context.

**Acceptance Scenarios**:

1. **Given** I am a user who has started the Active Listening course, **When** I open the app, **Then** I see the dashboard with my current lesson displayed in the hero card
2. **Given** I am viewing the dashboard, **When** I look at the lesson card, **Then** I see the lesson label "Continue Learning", lesson title, and lesson description
3. **Given** I am viewing the dashboard, **When** I look at the practice section, **Then** I see "Today's Practice" header and my current practice item with practice count
4. **Given** I am viewing the dashboard, **When** I check the footer, **Then** I see my current streak count and course completion percentage
5. **Given** I have an active practice item, **When** I view the dashboard, **Then** I see "Done" and "Replace" buttons for the practice item
6. **Given** I am on the dashboard, **When** I tap the red lesson card, **Then** I navigate to the lesson list screen

---

### User Story 2 - Navigate to Lesson List (Priority: P1)

As a learner, I want to view all available lessons in my current course, so that I can see my progress and select which lesson to start or review.

**Why this priority**: This is the primary navigation mechanism for accessing learning content. Users must be able to browse available lessons to engage with the learning material.

**Independent Test**: Can be fully tested by tapping the dashboard lesson card and verifying the lesson list displays with all lessons showing appropriate states (completed, active, locked). Delivers value by giving users visibility into their learning path.

**Acceptance Scenarios**:

1. **Given** I am on the dashboard, **When** I tap the "Continue Learning" card, **Then** I navigate to the lesson list screen
2. **Given** I am on the lesson list screen, **When** the screen loads, **Then** I see a back arrow button and the course title "Active Listening"
3. **Given** I am viewing the lesson list, **When** I look at the lessons, **Then** I see completed lessons with "Completed" tag and green left border
4. **Given** I am viewing the lesson list, **When** I look for my current lesson, **Then** I see it with "Up Next" tag and terracotta left border
5. **Given** I am viewing the lesson list, **When** I look at future lessons, **Then** I see them with "Locked" tag and neutral border
6. **Given** I am on the lesson list screen, **When** I tap the back arrow, **Then** I navigate back to the dashboard

---

### User Story 3 - Interact with Lessons on Click (Priority: P2)

As a learner, I want to see action buttons when I click lesson cards, so that I can start new lessons or review completed ones.

**Why this priority**: Provides discoverability and direct action for lessons. While not critical for basic navigation, it significantly improves user experience by making lesson actions obvious.

**Independent Test**: Can be fully tested by clicking lesson cards and verifying that status labels fade out while action buttons (START/REVIEW) appear. Delivers value by providing clear calls-to-action.

**Acceptance Scenarios**:

1. **Given** I am viewing a completed lesson card, **When** I click anywhere on the card, **Then** the "Completed" tag fades out and a "REVIEW" button appears at the bottom
2. **Given** I am viewing the "Up Next" lesson card, **When** I click anywhere on the card, **Then** the "Up Next" tag fades out and a "START" button appears at the bottom
3. **Given** I am viewing a locked lesson card, **When** I click on it, **Then** nothing changes (no interaction)
4. **Given** I click on a lesson card, **When** the button appears, **Then** the card height adjusts to accommodate the button with proper spacing
5. **Given** a lesson card is expanded, **When** I click on a different lesson card, **Then** the first card collapses and the new card expands
6. **Given** a lesson card is expanded, **When** I click on the same card outside the CTA button area, **Then** the card remains expanded
7. **Given** all lessons are completed, **When** I view the lesson list, **Then** all lessons show "Completed" tag and reveal "REVIEW" buttons when clicked

---

### User Story 4 - View Test Data (Priority: P1)

As a developer/tester, I want the database to be seeded with realistic test data, so that I can see and test the dashboard and lesson list with actual content.

**Why this priority**: Essential for testing and demonstrating the feature. Without test data, the screens cannot be properly validated or demonstrated.

**Independent Test**: Can be fully tested by checking the database for seeded course, lessons, and user progress data, then verifying this data displays correctly on both screens.

**Acceptance Scenarios**:

1. **Given** the database has been seeded, **When** I query the courses table, **Then** I see an "Active Listening" course
2. **Given** the database has been seeded, **When** I query the lessons table, **Then** I see at least 5 lessons with different completion states
3. **Given** the database has been seeded, **When** I query user progress, **Then** I see completed lessons marked with completion timestamps
4. **Given** the database has been seeded, **When** I view the dashboard, **Then** I see a practice item with a practice count (e.g., "Practiced 3× this week")
5. **Given** the database has been seeded, **When** I view the dashboard, **Then** I see realistic streak data (e.g., "7 days") and course completion percentage (e.g., "34%")

---

### Edge Cases

- What happens when a user has no practice items? → Dashboard displays "Today's Practice" header with "Add Practice" button only (no practice item card)
- What happens when a user has completed all lessons? → All lessons display "Completed" tag with green border; all show "REVIEW" button when clicked; no "Up Next" lesson shown
- What happens when a user has 0 streak days? → Hide streak display entirely until user has 1+ day streak
- What happens when the back navigation is triggered from the lesson list but there's no previous screen? (Should navigate to dashboard as fallback)
- What happens if lesson data fails to load? (Show error state with retry option)
- What happens when course completion is 0%? (Display "0%" clearly)
- What happens when a user has never practiced homework? (Show "Practiced 0× this week" or appropriate messaging)

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a dashboard screen as the default home screen showing current lesson progress
- **FR-002**: Dashboard MUST display a hero lesson card with lesson label, title, and description
- **FR-003**: Dashboard MUST display a "Today's Practice" section with current practice item and practice count, OR "Add Practice" button when no practice items exist
- **FR-004**: Dashboard MUST display footer statistics showing streak count (hidden if 0 days) and course completion percentage
- **FR-005**: Dashboard lesson card MUST be tappable/clickable to navigate to the lesson list
- **FR-031**: Dashboard MUST resolve the current lesson via `user_course_progress.current_lesson_id` for the active course (do not read from `user_lesson_progress` for the dashboard)
- **FR-006**: Lesson list screen MUST display all lessons for the current course with appropriate status indicators
- **FR-007**: Lesson list MUST categorize lessons with visual tags: "Completed", "Up Next", "Locked"
- **FR-008**: Lesson list MUST display a back navigation button with course title
- **FR-009**: Back button on lesson list MUST navigate back to the dashboard
- **FR-010**: Completed lessons MUST display with green left border accent
- **FR-011**: Active/Up Next lesson MUST display with terracotta left border accent
- **FR-012**: Locked lessons MUST display with neutral border accent
- **FR-013**: System MUST implement click/tap interaction revealing action buttons on lesson cards (only one card expanded at a time)
- **FR-014**: Completed lessons MUST reveal "REVIEW" button when clicked that navigates to the lesson content screen
- **FR-015**: Up Next lesson MUST reveal "START" button when clicked that navigates to the lesson content screen
- **FR-016**: Locked lessons MUST NOT reveal any action buttons when clicked (no interaction)
- **FR-029**: When a lesson card is clicked, any previously expanded card MUST collapse automatically
- **FR-030**: Clicking an expanded card outside the CTA button area MUST NOT collapse the card
- **FR-028**: Lesson content screen MUST include back navigation to return to the lesson list
- **FR-017**: Button reveal interaction MUST include smooth transitions: status tag fades out, content moves up, button fades in at bottom
- **FR-018**: Card height MUST expand to accommodate revealed button with proper spacing
- **FR-019**: System MUST seed the local database with test data (via `supabase/seed.sql`) including courses, lessons, and user progress
- **FR-020**: Test data MUST include at least one course ("Active Listening") with multiple lessons
- **FR-021**: Test data MUST include lessons in various states: completed, active (up next), and locked
- **FR-022**: Test data MUST include user progress records with completion timestamps
- **FR-023**: Test data MUST include practice items with practice counts
- **FR-024**: Test data MUST include streak data and course completion percentages
- **FR-025**: Dashboard and lesson list screens MUST match the design specifications in docs/design/design.html
- **FR-026**: Practice item actions ("Done" and "Replace" buttons) MUST be visible on dashboard
- **FR-027**: System MUST update the outdated epics documentation (docs/epics.md) to reflect current implementation

### Key Entities

- **Course**: Represents a learning course with title, description, and associated lessons
- **Lesson**: Represents an individual lesson within a course with title, description (short teaser-style text), and sequence order
- **User Course Progress**: Tracks where a user is in a course (including the next lesson via `current_lesson_id`)
- **User Lesson Progress**: Tracks which lessons a user has completed with completion timestamps (analytics-oriented)
- **Practice Item**: Represents a homework practice assigned to a user with description and practice count
- **User Streak**: Tracks consecutive days of user practice activity

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can navigate from dashboard to lesson list in a single tap/click
- **SC-002**: Dashboard displays all required information (current lesson, practice, stats) within 2 seconds of screen load
- **SC-003**: Lesson list displays all course lessons with correct status indicators within 2 seconds of navigation
- **SC-004**: 100% of lesson cards correctly display their status (completed/up next/locked) based on user progress data
- **SC-005**: Click/tap interaction transitions (tag fade out, button fade in) complete within 200-300ms
- **SC-006**: Back navigation from lesson list to dashboard completes within 500ms
- **SC-007**: Test database contains at least 5 lessons with varied completion states
- **SC-008**: All UI elements match the design specifications (colors, spacing, typography, borders)
- **SC-009**: Screens are responsive and display correctly on mobile, tablet, and desktop viewports
- **SC-010**: Users can identify their next action (continue learning or review) at a glance on both screens

## Assumptions

- Users are authenticated and have an active session (authentication is handled elsewhere)
- Course data and lesson content already exist in the database structure (seeded separately or via content management)
- Only one course ("Active Listening") is active for MVP testing purposes
- Practice items are managed separately and this feature only displays them
- Streak calculation logic exists and provides accurate daily streak counts
- Course completion percentage is calculated based on completed lessons / total lessons
- The design uses the "Warm Blend" theme with terracotta (#d46349) and green (#7c9473) accent colors
- Click/tap interactions work consistently across web and mobile platforms
- Navigation is handled by existing routing infrastructure (Expo Router or equivalent)
- Lesson content screens and exercise functionality are out of scope for this feature, EXCEPT the lesson screen must have functional back navigation to the lesson list
- "Done" and "Replace" buttons on practice items are displayed but their functionality is out of scope

## Dependencies

- Existing database schema with courses, lessons, user_progress, practice items, and streak tables
- Authentication system providing current user context
- Design system/UI library providing button, card, and text components with theme support
- Routing infrastructure supporting screen navigation and back button functionality
- Database seeding capability to populate test data

## Open Questions

None - all aspects have reasonable defaults based on the provided design mockups and epic references.
