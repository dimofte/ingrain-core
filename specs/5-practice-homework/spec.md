# Feature Specification: Real-World Practice & Homework

**Feature Branch**: `5-practice-homework`
**Created**: 2025-12-14
**Status**: Ready
**Source**: Migrated from BMAD Epic 5

## User Scenarios & Testing

### User Story 1 - Homework Options After Lesson (Priority: P1)

As a user, I want to be offered relevant homework practices after completing a lesson, so that I can apply what I learned.

**Why this priority**: Bridges learning to real-world behavior change.

**Independent Test**: Complete lesson, verify 2-3 homework options displayed, select one, verify saved.

**Acceptance Scenarios**:

1. **Given** I completed a lesson, **When** completion screen shows, **Then** 2-3 homework options displayed
2. **Given** I see homework options, **When** I select one, **Then** selection saved with timestamp
3. **Given** I see homework options, **When** I tap "Skip", **Then** I return to dashboard without homework
4. **Given** options shown, **When** I view them, **Then** each has clear 1-2 sentence description

---

### User Story 2 - Display Active Homework (Priority: P1)

As a user, I want to see my current homework on the dashboard, so that I'm reminded what to practice.

**Why this priority**: Daily visibility drives practice behavior.

**Independent Test**: Select homework, verify it appears on dashboard with description.

**Acceptance Scenarios**:

1. **Given** I have active homework, **When** dashboard loads, **Then** homework card is visible
2. **Given** homework displayed, **When** I tap it, **Then** detailed view opens
3. **Given** no active homework, **When** dashboard loads, **Then** "Complete a lesson to get homework" shown
4. **Given** homework card, **When** visible, **Then** "Mark as Practiced" button is accessible

---

### User Story 3 - Homework Details and Examples (Priority: P1)

As a user, I want detailed guidance and examples for my homework, so that I understand how to apply it.

**Why this priority**: Clear guidance increases practice success.

**Independent Test**: Open homework details, verify examples and tips displayed.

**Acceptance Scenarios**:

1. **Given** I tap homework card, **When** detail screen opens, **Then** full description shown
2. **Given** detail screen, **When** viewing, **Then** 2-3 example scenarios displayed
3. **Given** detail screen, **When** viewing, **Then** practical tips are included
4. **Given** detail screen, **When** viewing, **Then** "Mark as Practiced" button available

---

### User Story 4 - Self-Report Practice Completion (Priority: P1)

As a user, I want to mark when I practiced my homework, so that I track real-world application.

**Why this priority**: Core feedback loop for behavior change.

**Independent Test**: Tap "Mark as Practiced", verify count increments, toast shown.

**Acceptance Scenarios**:

1. **Given** I tap "Mark as Practiced", **When** action completes, **Then** confirmation toast appears
2. **Given** I mark practice, **When** count updates, **Then** completion count increments by 1
3. **Given** I mark practice, **When** I check dashboard, **Then** updated count is visible
4. **Given** I practice multiple times, **When** I mark each, **Then** all are recorded (no daily limit)

---

### User Story 5 - Practice History Display (Priority: P2)

As a user, I want to see how many times I've practiced my homework, so that I see my consistency.

**Why this priority**: Reinforces practice habit with visible progress.

**Independent Test**: Mark practice multiple times, verify count and frequency shown.

**Acceptance Scenarios**:

1. **Given** I have practiced, **When** I view homework details, **Then** total count displayed
2. **Given** I practiced this week, **When** viewing details, **Then** "3 times this week" shown
3. **Given** I never practiced, **When** viewing details, **Then** encouraging message shown

---

### User Story 6 - Replace Homework with New Practice (Priority: P2)

As a user, I want to select new homework after completing another lesson, so that I work on different skills.

**Why this priority**: Progression through skill building.

**Independent Test**: Complete lesson with active homework, select new, verify old archived.

**Acceptance Scenarios**:

1. **Given** I have active homework, **When** I complete another lesson, **Then** new options offered
2. **Given** I select new homework, **When** selection saves, **Then** previous homework archived
3. **Given** homework archived, **When** I check history, **Then** old homework still visible with stats
4. **Given** any time, **When** I check, **Then** only one homework can be active

---

### User Story 7 - Weekly Practice Summary (Priority: P3)

As a user, I want to see a weekly summary of my practice, so that I reflect on consistency.

**Why this priority**: Nice-to-have for MVP reflection.

**Independent Test**: Practice throughout week, verify weekly summary shows correct count.

**Acceptance Scenarios**:

1. **Given** I practiced this week, **When** I view summary, **Then** practice count shown
2. **Given** summary displayed, **When** viewing, **Then** encouraging message based on performance
3. **Given** new week starts, **When** summary resets, **Then** previous week stats archived

---

### User Story 8 - Practice Archive View (Priority: P3)

As a user, I want to see past homework and practice counts, so that I review my journey.

**Why this priority**: Nice-to-have for reflection.

**Independent Test**: Complete multiple homework cycles, verify archive shows all with stats.

**Acceptance Scenarios**:

1. **Given** I have archived homework, **When** I view archive, **Then** all past practices listed
2. **Given** archive entry, **When** viewing, **Then** description and completion count shown
3. **Given** archive entry, **When** viewing, **Then** date range (selected to archived) shown

---

### User Story 9 - Smart Homework Suggestions (Priority: P2)

As a developer, I want homework suggestions to match lesson topics, so that users get relevant practices.

**Why this priority**: Relevance increases engagement.

**Independent Test**: Complete lesson with specific skills, verify homework options match skills.

**Acceptance Scenarios**:

1. **Given** lesson has skill tags, **When** homework generated, **Then** options match tags
2. **Given** no exact tag match, **When** homework generated, **Then** related options shown
3. **Given** multiple completions, **When** options generated, **Then** variety maintained (no repeats)

---

### User Story 10 - Practice Reminders via Notifications (Priority: P3)

As a user, I want occasional reminders about my homework, so that I stay engaged with real-world application.

**Why this priority**: Nice-to-have engagement booster.

**Independent Test**: Have active homework, verify notification mentions homework ~50% of time.

**Acceptance Scenarios**:

1. **Given** active homework exists, **When** notification sent, **Then** ~50% mention homework
2. **Given** homework reminder, **When** I tap notification, **Then** app opens to homework details
3. **Given** no practice in 7+ days, **When** notification scheduled, **Then** homework reminder paused

---

### Edge Cases

- What happens if lesson has no linked homework? Show generic "reflection" homework options.
- What happens if user archives homework without practicing? Archive with 0 count, show encouraging message.
- What happens if all homework options already completed? Suggest repeating most relevant one.

## Requirements

### Functional Requirements

- **FR-001**: System MUST offer 2-3 homework options after lesson completion
- **FR-002**: Homework options MUST be linked to lesson skills/topics
- **FR-003**: User MUST be able to skip homework selection
- **FR-004**: Only ONE homework can be active at a time
- **FR-005**: Practice count MUST increment on each "Mark as Practiced" tap
- **FR-006**: Archived homework MUST retain completion statistics
- **FR-007**: Dashboard MUST show active homework prominently
- **FR-008**: Homework details MUST include examples and tips
- **FR-009**: user_practice rows created via trigger on lesson completion
- **FR-010**: All interactive elements MUST have data-testid attributes

### Key Entities

- **PracticeOptions**: title, description, guidance, examples[], tips[], is_published
- **LessonPractice**: lesson_id, practice_id, ideal_rep_count (link table)
- **UserPractice**: user_id, practice_id, is_active, total_practice, session_practice, pending_ideal

## Success Criteria

### Measurable Outcomes

- **SC-001**: 60%+ of users select homework after lesson completion
- **SC-002**: Average 2+ practice completions per active homework
- **SC-003**: Homework detail screen accessible in under 2 taps
- **SC-004**: Users understand what to practice (qualitative feedback)
