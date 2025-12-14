# Feature Specification: Lesson Engine & Content Delivery

**Feature Branch**: `3-lesson-engine`
**Created**: 2025-12-14
**Status**: Ready
**Source**: Migrated from BMAD Epic 3

## User Scenarios & Testing

### User Story 1 - Navigate Lesson Screens (Priority: P1)

As a user, I want to navigate through lesson screens sequentially, so that I progress through content in a structured flow.

**Why this priority**: Core learning experience - everything else builds on this.

**Independent Test**: Start lesson, navigate through 3 screens, verify progress indicator updates.

**Acceptance Scenarios**:

1. **Given** I start a lesson, **When** it loads, **Then** first screen displays, progress shows "1 of N", Next button available
2. **Given** I am on a screen, **When** I tap Next (after meeting requirements), **Then** next screen loads, progress updates
3. **Given** I tap exit mid-lesson, **When** confirmation shown, **Then** progress is NOT saved (lessons are atomic)

---

### User Story 2 - View Information Screens (Priority: P1)

As a user, I want to read informational content in bite-sized chunks, so that I learn concepts clearly.

**Why this priority**: Theory delivery is foundational to learning.

**Independent Test**: Load info screen, verify text renders, Next button enabled immediately.

**Acceptance Scenarios**:

1. **Given** screen type is "info", **When** it loads, **Then** title and body display with proper formatting
2. **Given** info screen loaded, **When** I see it, **Then** Next button is immediately enabled (no interaction required)

---

### User Story 3 - Complete Multiple Choice Single (Priority: P1)

As a user, I want to answer single-answer multiple choice questions, so that I practice identifying correct concepts.

**Why this priority**: Most common exercise type.

**Independent Test**: Select answer, tap Next, verify feedback shown with explanation.

**Acceptance Scenarios**:

1. **Given** screen type is "multiple_choice_single", **When** it loads, **Then** question displays, options shown as selectable buttons
2. **Given** I select an option, **When** I tap Next, **Then** immediate feedback shows correct/incorrect with explanation
3. **Given** I answered incorrectly, **When** feedback shown, **Then** exercise flagged for adaptive repetition

---

### User Story 4 - Complete Multiple Choice Multi (Priority: P1)

As a user, I want to select all correct answers from a list, so that I practice comprehensive understanding.

**Why this priority**: Common exercise type.

**Independent Test**: Select multiple options, submit, verify correct selections highlighted.

**Acceptance Scenarios**:

1. **Given** screen type is "multiple_choice_multi", **When** it loads, **Then** question shows "Select all that apply", checkboxes shown
2. **Given** I select multiple options, **When** I submit, **Then** feedback shows which were correct/incorrect

---

### User Story 5 - Complete Ordering Exercise (Priority: P2)

As a user, I want to arrange items in correct sequence, so that I practice understanding process flows.

**Why this priority**: Important but less common than MC.

**Independent Test**: Reorder items, submit, verify correct order shown.

**Acceptance Scenarios**:

1. **Given** screen type is "ordering", **When** it loads, **Then** items shown in random order, drag/buttons to reorder
2. **Given** I reorder items, **When** I submit, **Then** feedback shows correct sequence

---

### User Story 6 - Complete Matching Exercise (Priority: P2)

As a user, I want to match items from two columns, so that I practice connecting related concepts.

**Why this priority**: Important but less common.

**Independent Test**: Create pairs, submit, verify correct pairs highlighted.

**Acceptance Scenarios**:

1. **Given** screen type is "matching", **When** it loads, **Then** left column fixed, right column randomized, tap-to-pair
2. **Given** I match all items, **When** I submit, **Then** feedback shows which pairs correct/incorrect

---

### User Story 7 - Track Lesson Completion (Priority: P1)

As a user, I want my lesson completion saved, so that my progress is recorded and next lesson unlocks.

**Why this priority**: Progress persistence is essential.

**Independent Test**: Complete lesson, verify database record created, next lesson accessible.

**Acceptance Scenarios**:

1. **Given** I complete final screen, **When** I tap Finish, **Then** completion saved with timestamp, course progress updates
2. **Given** lesson completed, **When** I return to course map, **Then** lesson shows checkmark, next lesson unlocked

---

### User Story 8 - Adaptive Repetition Queue (Priority: P2)

As a user, I want failed exercises to reappear in future lessons, so that I master concepts I struggled with.

**Why this priority**: Reinforcement learning improves retention.

**Independent Test**: Fail exercise, start next lesson, verify failed exercise appears as "Review".

**Acceptance Scenarios**:

1. **Given** I failed exercises previously, **When** I start new lesson, **Then** 1-2 review exercises injected
2. **Given** I pass a review exercise, **When** lesson ends, **Then** exercise removed from retry queue

---

### Edge Cases

- What happens if lesson content fails to load? Show error with retry button.
- What happens if user loses connection mid-lesson? Cache screens, sync on reconnect.
- What happens if no failed exercises exist? Lesson proceeds normally without reviews.

## Requirements

### Functional Requirements

- **FR-001**: System MUST display screens sequentially (no skipping)
- **FR-002**: System MUST support 5 screen types: info, multiple_choice_single, multiple_choice_multi, ordering, matching
- **FR-003**: Lessons MUST be atomic (no partial progress saved)
- **FR-004**: System MUST show immediate feedback after exercise submission
- **FR-005**: System MUST track failed exercises for adaptive repetition
- **FR-006**: System MUST inject 1-2 review exercises per lesson (max)
- **FR-007**: System MUST mark review exercises distinctly ("Review" badge)
- **FR-008**: Completion MUST update user_lesson_progress and user_course_progress
- **FR-009**: All interactive elements MUST have data-testid attributes
- **FR-010**: Loading MUST use LoadingSkeleton, errors MUST show retry option

### Key Entities

- **Lesson**: Container for screens with metadata
- **Screen**: Individual content unit with type-specific JSONB content
- **UserLessonProgress**: Tracks completion per user per lesson
- **UserExerciseMistakes**: Tracks wrong answers for adaptive repetition

## Success Criteria

### Measurable Outcomes

- **SC-001**: Lesson screens load in under 1 second
- **SC-002**: Users can complete a lesson in 3-6 minutes
- **SC-003**: Exercise feedback appears within 500ms of submission
- **SC-004**: Failed exercises reappear within next 3 lessons
