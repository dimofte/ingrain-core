# Feature Specification: Progress, Navigation & Engagement

**Feature Branch**: `4-progress-engagement`
**Created**: 2025-12-14
**Status**: Ready
**Source**: Migrated from BMAD Epic 4

## User Scenarios & Testing

### User Story 1 - Dashboard Progress Overview (Priority: P1)

As a user, I want to see my learning status at a glance, so that I understand where I am and what to do next.

**Why this priority**: Primary entry point after login.

**Independent Test**: Load dashboard, verify streak, progress percentage, and "Continue Learning" button visible.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** dashboard loads, **Then** current streak count is shown prominently
2. **Given** I have course progress, **When** dashboard loads, **Then** overall course progress percentage is visible
3. **Given** I have incomplete lessons, **When** I tap "Continue Learning", **Then** I navigate to next incomplete lesson
4. **Given** I have active homework, **When** dashboard loads, **Then** active homework is displayed

---

### User Story 2 - Course Navigation Map (Priority: P1)

As a user, I want to browse course structure and see my progress, so that I understand the learning path.

**Why this priority**: Essential for course navigation.

**Independent Test**: View course, verify sections display with progress indicators and lesson states.

**Acceptance Scenarios**:

1. **Given** I view course navigation, **When** I see sections, **Then** sections display in order with lesson counts
2. **Given** I have completed lessons, **When** I view course, **Then** completed lessons show checkmarks
3. **Given** I am mid-course, **When** I view lessons, **Then** current lesson is highlighted, future lessons are locked
4. **Given** I tap a completed lesson, **When** it opens, **Then** lesson loads in review mode

---

### User Story 3 - Daily Streak Tracking (Priority: P1)

As a user, I want to track consecutive days of practice, so that I stay motivated to practice daily.

**Why this priority**: Core engagement mechanic.

**Independent Test**: Complete lesson, verify streak increments, miss a day, verify streak resets.

**Acceptance Scenarios**:

1. **Given** I completed a lesson today, **When** I complete another today, **Then** streak does NOT increment (one per day)
2. **Given** I practiced yesterday, **When** I complete a lesson today, **Then** streak increments by 1
3. **Given** I missed yesterday, **When** I complete a lesson today, **Then** streak resets to 1
4. **Given** streak updates, **When** dashboard loads, **Then** current and longest streak are visible

---

### User Story 4 - Milestone Celebrations (Priority: P2)

As a user, I want to be celebrated when I reach streak milestones, so that my effort feels recognized.

**Why this priority**: Engagement booster, not blocking.

**Independent Test**: Reach 7-day streak, verify celebration modal appears.

**Acceptance Scenarios**:

1. **Given** I reach 7/14/30/60/90 day streak, **When** milestone detected, **Then** congratulatory modal appears
2. **Given** milestone modal shown, **When** I dismiss it, **Then** I continue normally
3. **Given** I earned a badge, **When** I view achievements, **Then** badge is visible with earned date

---

### User Story 5 - Push Notifications (Priority: P2)

As a user, I want daily reminders at my preferred time, so that I maintain my practice habit.

**Why this priority**: Retention feature, requires notification setup.

**Independent Test**: Set notification time, verify notification arrives at scheduled time.

**Acceptance Scenarios**:

1. **Given** I set notification time, **When** time arrives, **Then** push notification sent (PWA/web)
2. **Given** I already completed a lesson today, **When** notification time arrives, **Then** notification is NOT sent
3. **Given** I tap notification, **When** app opens, **Then** I land on dashboard

---

### User Story 6 - Notification Time Settings (Priority: P2)

As a user, I want to change my notification time, so that reminders arrive when I'm available.

**Why this priority**: Settings feature, depends on notifications.

**Independent Test**: Change notification time in settings, verify change persists.

**Acceptance Scenarios**:

1. **Given** I am in settings, **When** I change notification time, **Then** new time is saved to profile
2. **Given** I change time, **When** next notification triggers, **Then** it arrives at new time
3. **Given** I disable notifications, **When** notification time arrives, **Then** no notification sent

---

### User Story 7 - Section Progress Display (Priority: P2)

As a user, I want to see progress within each section, so that I know how close I am to finishing.

**Why this priority**: Visual feedback, secondary to navigation.

**Independent Test**: View section, verify progress bar shows correct percentage.

**Acceptance Scenarios**:

1. **Given** I view a section, **When** it displays, **Then** progress bar shows completion percentage
2. **Given** I have 3/5 lessons done, **When** I view section, **Then** text shows "3 of 5 complete"
3. **Given** I complete a lesson, **When** I return to course map, **Then** section progress updates immediately

---

### User Story 8 - Quick Lesson Access (Priority: P1)

As a user, I want quick access to my next lesson from dashboard, so that I start learning immediately.

**Why this priority**: Reduces friction to daily practice.

**Independent Test**: Tap "Continue Learning", verify navigation to correct next lesson.

**Acceptance Scenarios**:

1. **Given** I tap "Continue Learning", **When** next lesson exists, **Then** I navigate directly to it
2. **Given** all lessons complete, **When** I tap button, **Then** completion celebration shown
3. **Given** I'm loading next lesson, **When** waiting, **Then** loading spinner is visible

---

### User Story 9 - Recent Activity Feed (Priority: P3)

As a user, I want to see recent learning activity, so that I can review what I've accomplished.

**Why this priority**: Nice-to-have for MVP.

**Independent Test**: Complete lessons, verify activity feed shows recent completions.

**Acceptance Scenarios**:

1. **Given** I completed lessons, **When** I view activity feed, **Then** recent completions shown with timestamps
2. **Given** activity exists, **When** I view feed, **Then** last 7 days of activity displayed
3. **Given** no recent activity, **When** I view feed, **Then** encouraging empty state shown

---

### User Story 10 - Lesson Review Mode (Priority: P2)

As a user, I want to revisit completed lessons, so that I can reinforce concepts.

**Why this priority**: Supports learning retention.

**Independent Test**: Tap completed lesson, verify "Review" badge shown, progress NOT affected.

**Acceptance Scenarios**:

1. **Given** I tap a completed lesson, **When** it opens, **Then** "Review" badge is shown
2. **Given** I'm in review mode, **When** I answer exercises, **Then** feedback still shown
3. **Given** I'm in review mode, **When** I finish, **Then** completion NOT recorded again, streak NOT affected

---

### Edge Cases

- What happens if streak calculation spans timezones? Use user's configured timezone.
- What happens if notification permission denied? App functions without notifications, settings shows enable option.
- What happens if activity feed has no data? Show encouraging empty state.

## Requirements

### Functional Requirements

- **FR-001**: Dashboard MUST show current streak, progress, and "Continue Learning" button
- **FR-002**: Course navigation MUST show sections with lessons in order
- **FR-003**: Completed lessons MUST show checkmarks, current highlighted, future locked
- **FR-004**: Streak MUST increment once per day on lesson completion
- **FR-005**: Streak MUST reset to 1 if user misses a day
- **FR-006**: Milestones (7, 14, 30, 60, 90 days) MUST trigger celebration modal
- **FR-007**: Notifications MUST respect user's preferred time
- **FR-008**: Notifications MUST NOT send if user already practiced today
- **FR-009**: Review mode MUST NOT affect progress or streak
- **FR-010**: All interactive elements MUST have data-testid attributes

### Key Entities

- **UserStreak**: current_streak, longest_streak, last_activity_date, milestone_celebrated
- **UserCourseProgress**: user_id, course_id, current_section_id, current_lesson_id
- **UserActivity**: activity_type, reference_id, metadata, created_at

## Success Criteria

### Measurable Outcomes

- **SC-001**: Dashboard loads in under 1 second
- **SC-002**: 70%+ of active users maintain 3+ day streaks
- **SC-003**: Notification open rate > 20%
- **SC-004**: Users can navigate to next lesson in under 3 taps
