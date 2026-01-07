# Feature Specification: Onboarding & Design Fixes

**Feature Branch**: `main` (no separate branch)
**Created**: 2026-01-04
**Status**: Draft
**Input**: User description: "Fix onboarding and design issues: auth redirect bug, navigation restructure, unified dashboard, active days tracking"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Post-Registration Navigation (Priority: P1)

A new user registers using Google (or other OAuth provider). After successful registration, they should be automatically taken to the dashboard ready to start learning, not redirected to a login screen requiring them to sign in again.

**Why this priority**: This is a critical bug that breaks the first-time user experience. Users who just registered should never see a login screen - this causes confusion and friction at the most critical moment of onboarding.

**Independent Test**: Can be tested by registering a new account and verifying immediate dashboard access without additional login.

**Acceptance Scenarios**:

1. **Given** a user is on the login/registration screen, **When** they complete OAuth registration (first-time sign-up), **Then** they are taken directly to the dashboard without seeing a login screen
2. **Given** a user has just registered, **When** the dashboard loads, **Then** their session is valid and they see the first-time user dashboard variant
3. **Given** a user attempts OAuth registration but it fails, **When** the error occurs, **Then** they see an appropriate error message on the current screen (not redirected to login)

---

### User Story 2 - Unified Dashboard for First-Time Users (Priority: P1)

When a user logs in for the first time (Day 1), they see a specialized version of the dashboard that welcomes them and guides them toward their first lesson. This replaces the separate onboarding screen.

**Why this priority**: The first impression must be welcoming and action-oriented. A unified dashboard approach reduces confusion and provides clear next steps.

**Independent Test**: Can be tested by logging in as a new user with no completed lessons and verifying the welcome variant displays.

**Acceptance Scenarios**:

1. **Given** a user logs in for the first time (no lesson history), **When** the dashboard loads, **Then** they see the welcome variant with greeting, "First Lesson" card, and explanatory practice section
2. **Given** a first-time user is on the dashboard, **When** they view the lesson card, **Then** it displays "First Lesson" as the label (not "Continue Learning")
3. **Given** a first-time user is on the dashboard, **When** they view the practice section, **Then** they see an explanatory empty state explaining that practice unlocks after completing lessons
4. **Given** a first-time user is on the dashboard, **When** they view the practice section, **Then** they see a locked/teaser practice item showing what's coming
5. **Given** a user has completed at least one lesson, **When** they return to dashboard, **Then** they see the regular dashboard (not the welcome variant)

---

### User Story 3 - Navigation Restructure (Priority: P2)

The app navigation is simplified by removing tab-based navigation. The settings page (formerly "profile") is now accessible via a footer link within the dashboard, following the design shown in the updated mockups.

**Why this priority**: Simplifies the UI and creates a cleaner, more focused user experience. The dashboard becomes the primary hub.

**Independent Test**: Can be tested by navigating to settings via the footer link and verifying tabs are no longer present.

**Acceptance Scenarios**:

1. **Given** a user is on the dashboard, **When** they look at the footer, **Then** they see a "Settings" link with gear icon
2. **Given** a user is on the dashboard, **When** they tap the "Settings" link in the footer, **Then** they navigate to the settings screen
3. **Given** a user is anywhere in the app, **When** they look for navigation tabs (bottom tab bar), **Then** no tab bar is visible
4. **Given** a user navigates to "/settings", **When** the page loads, **Then** they see the settings/profile content (previously at "/profile")
5. **Given** a user navigates to "/profile" (old path), **When** the route is accessed, **Then** they are redirected to "/settings"

---

### User Story 4 - Active Days Tracking (Priority: P2)

The footer displays "Day X" where X represents the user's total number of active days. A day is counted as active if the user completed at least one lesson OR marked at least one practice as done during that calendar day.

**Why this priority**: Provides visible progress indicator that motivates continued engagement. Less pressure than streak (doesn't reset on missed days).

**Independent Test**: Can be tested by completing a lesson, verifying the day counter increments, and checking it doesn't increment again on the same day.

**Acceptance Scenarios**:

1. **Given** a new user on Day 1, **When** they view the dashboard footer, **Then** they see "Day 1" displayed
2. **Given** a user completes a lesson on a new calendar day, **When** the lesson is marked complete, **Then** their active day count increments by 1
3. **Given** a user marks a practice as done on a new calendar day, **When** the practice is marked complete, **Then** their active day count increments by 1
4. **Given** a user has already completed a lesson today, **When** they complete another lesson the same day, **Then** their active day count does NOT increment (already counted)
5. **Given** a user has already marked practice done today, **When** they complete a lesson the same day, **Then** their active day count does NOT increment (already counted)
6. **Given** a user skips multiple days, **When** they return and complete an activity, **Then** their active day count increments by 1 (only counts days with activity, not consecutive days)
7. **Given** a user has 15 active days, **When** they view the footer, **Then** it displays "Day 15"

---

### Edge Cases

- What happens when a user's OAuth session expires during registration flow? Show error message and prompt to retry, do not redirect to login.
- How does the system handle a user who registers, closes app before dashboard loads, then returns? Should restore session and show dashboard directly.
- What happens if day tracking data is corrupted or missing? Default to Day 1 and start counting from next activity.
- How does the system count days across timezones? Use device's local timezone for day boundary calculations.
- What happens if a user completes a lesson at 11:59 PM and another at 12:01 AM? These count as two separate active days (different calendar days).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST automatically redirect users to the dashboard immediately after successful OAuth registration (no intermediate login screen)
- **FR-002**: System MUST distinguish between first-time users (no completed lessons) and returning users for dashboard display
- **FR-003**: System MUST display welcome variant of dashboard for first-time users including greeting, "First Lesson" label, and practice explanation
- **FR-004**: System MUST display explanatory empty state in practice section for users with no unlocked practices
- **FR-005**: System MUST display locked/teaser practice item showing upcoming practice content
- **FR-006**: System MUST remove tab-based navigation from the app
- **FR-007**: System MUST provide settings access via footer link on dashboard
- **FR-008**: System MUST redirect "/profile" route to "/settings"
- **FR-009**: System MUST track active days where activity = lesson completion OR practice marked done
- **FR-010**: System MUST count each calendar day with activity only once (not per activity)
- **FR-011**: System MUST display "Day X" in the dashboard footer where X is total active days
- **FR-012**: System MUST use device local timezone for day boundary calculations
- **FR-013**: System MUST persist active day data locally (offline-first) and sync to server when online, ensuring data survives app restarts, re-logins, and device changes

### Key Entities

- **User Active Day**: Represents a single calendar day where the user performed qualifying activity. Attributes: user reference, calendar date (in local timezone), activity type (lesson/practice), timestamp of first activity.
- **User Stats**: Aggregate data including total active days count, last active date, first active date. Derived from active day records.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of new registrations result in immediate dashboard access without additional login steps
- **SC-002**: First-time users see the welcome dashboard variant within 2 seconds of registration completion
- **SC-003**: Settings is accessible within 1 tap from the dashboard (via footer link)
- **SC-004**: Active day count accurately reflects all days with qualifying activity (verifiable via test scenarios)
- **SC-005**: Dashboard loading time remains under 3 seconds for both first-time and returning users
- **SC-006**: No user-visible tab bar appears anywhere in the app after this change

## Clarifications

### Session 2026-01-04

- Q: Where should active days be stored and synced? → A: Hybrid (offline-first) - Local storage with server sync when online

## Assumptions

- OAuth providers (Google) return valid sessions immediately upon successful registration
- The existing dashboard component can be conditionally rendered based on user state
- Device timezone is accessible and reliable for day calculations
- Practice completion tracking already exists in the system (for triggering active day count)
- The design mockups in `docs/design/design.html` represent the approved visual design
