# Feature Specification: Lesson Integration

**Feature Branch**: `lesson-full` (existing)
**Created**: 2025-12-30
**Status**: Draft
**Input**: User description: "Integrating lesson screens into real app flow with JSONB schema formalization, DB seeds, exit confirmation, and progress dot coloring"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete a Theory Lesson (Priority: P1)

A learner navigates from the lesson list, enters a theory lesson, reads through information screens with tap-to-reveal paragraphs, answers MCQ quiz questions interspersed between content loops, and sees their progress reflected in the progress bar. Upon completion, they return to the lesson list.

**Why this priority**: Theory lessons are the foundation of the learning experience - users must be able to consume educational content before practicing. This validates the core information delivery loop.

**Independent Test**: Can be fully tested by navigating to a theory lesson, tapping through all info screens, answering quiz questions, and verifying the lesson completes and returns to lesson list.

**Acceptance Scenarios**:

1. **Given** a user on the lesson list screen with a theory lesson available, **When** they tap the lesson card, **Then** they enter the lesson and see the first information screen with progress dots showing current position.

2. **Given** a user on an information screen with unrevealed paragraphs, **When** they tap anywhere on the screen, **Then** the next paragraph reveals with the active border indicator moving to it.

3. **Given** a user on an information screen with all paragraphs revealed, **When** they tap the "Continue" button, **Then** they advance to the next screen and the progress dot for the completed screen turns green.

4. **Given** a user on an MCQ quiz screen, **When** they select an answer and tap "Check", **Then** they see feedback (correct/incorrect) and can continue to the next screen.

5. **Given** a user who answered correctly on a quiz screen, **When** they view the progress bar, **Then** the dot for that screen shows as green (success).

6. **Given** a user on the final screen of a theory lesson, **When** they tap "Continue", **Then** they are navigated back to the lesson list screen.

---

### User Story 2 - Complete a Practice Lesson (Priority: P1)

A learner enters a practice lesson containing various exercise types (MCQ, multi-select, ordering, matching), completes each exercise, and sees their progress dots colored based on answer correctness (green for correct, red for incorrect).

**Why this priority**: Practice lessons validate skill acquisition and are equally critical to the learning flow. The variety of exercise types tests the full breadth of the interaction model.

**Independent Test**: Can be fully tested by entering a practice lesson with 8 exercises, completing each one (some correctly, some incorrectly), and verifying progress dot colors match answer correctness.

**Acceptance Scenarios**:

1. **Given** a user on a practice lesson MCQ screen, **When** they select the correct answer and tap "Check", **Then** the progress dot for that screen turns green (success).

2. **Given** a user on a practice lesson MCQ screen, **When** they select an incorrect answer and tap "Check", **Then** the progress dot for that screen turns red (accent/error).

3. **Given** a user on a multi-select screen, **When** they select all correct options (and no incorrect ones) and tap "Check", **Then** they see success feedback and the progress dot turns green.

4. **Given** a user on an ordering screen, **When** they arrange all fragments in the correct order and tap "Check", **Then** they see success feedback and the progress dot turns green.

5. **Given** a user on a matching screen, **When** they match all pairs correctly, **Then** the "Continue" button enables and when pressed the progress dot turns green.

6. **Given** a user on any exercise screen who answers incorrectly, **When** they view the progress bar after continuing, **Then** the dot for that screen shows as red.

---

### User Story 3 - Exit Lesson with Confirmation (Priority: P2)

A learner who wants to leave a lesson early taps the close (X) button and sees a confirmation dialog asking "Quit lesson?" with options to "Continue learning" or "Leave". Confirming exit navigates them back to the lesson list.

**Why this priority**: Exit confirmation prevents accidental loss of progress and is a standard UX pattern. However, it's secondary to core lesson completion flows.

**Independent Test**: Can be tested by starting any lesson, tapping the X button, and verifying the confirmation sheet appears with correct buttons and behavior.

**Acceptance Scenarios**:

1. **Given** a user on any lesson screen, **When** they tap the close (X) button, **Then** a bottom sheet appears with title "Quit lesson?" and two buttons: "Continue learning" (primary) and "Leave" (ghost danger style).

2. **Given** a user viewing the exit confirmation sheet, **When** they tap "Continue learning", **Then** the sheet dismisses and they remain on the current lesson screen.

3. **Given** a user viewing the exit confirmation sheet, **When** they tap "Leave", **Then** they are navigated to the lesson list screen.

4. **Given** a user viewing the exit confirmation sheet, **When** they tap the dimmed overlay background, **Then** the sheet dismisses and they remain on the current lesson screen.

---

### User Story 4 - View Lesson with Seeded Content (Priority: P1)

The system contains seeded database content for both a theory lesson and a practice lesson so that learners have actual content to consume during testing and development.

**Why this priority**: Without seed data, none of the other user stories can be tested. This is foundational infrastructure.

**Independent Test**: Can be tested by querying the database to verify lessons, screens, and content exist, then verifying the app renders this content correctly.

**Acceptance Scenarios**:

1. **Given** the database has been seeded, **When** querying the `lessons` table, **Then** at least one theory lesson and one practice lesson exist.

2. **Given** a seeded theory lesson exists, **When** viewing its screens, **Then** it contains 18-22 screens following the "Loop" rhythm (info content → quiz anchors).

3. **Given** a seeded practice lesson exists, **When** viewing its screens, **Then** it contains exactly 8 exercises: 3 MCQ, 2 multi-select, 2 ordering, 1 matching.

4. **Given** seeded screen content, **When** the app renders a screen, **Then** the JSONB content is correctly parsed and displayed using the appropriate component.

---

### Edge Cases

- What happens when a lesson has zero screens? Display an error or empty state and allow exit.
- How does the system handle corrupted/malformed JSONB content? Log error and skip to next screen with graceful degradation.
- What happens if a user completes a lesson that was deleted server-side? Handle 404 gracefully, return to lesson list.
- What happens when network is lost mid-lesson? Lessons should work offline once loaded; progress persists locally.

#### Edge Case Acceptance Criteria

1. **Zero screens**: **Given** a lesson with zero screens, **When** user enters the lesson, **Then** display EmptyState with message "No content available" and show only the exit (X) button.

2. **Malformed JSONB**: **Given** a screen with invalid/malformed JSONB content, **When** rendering that screen, **Then** log error to console, skip to next screen automatically, and mark skipped screen as 'info' result (green dot).

## Requirements *(mandatory)*

### Functional Requirements

#### JSONB Content Schema

- **FR-001**: System MUST define and enforce a TypeScript type schema for each screen type's JSONB content.
- **FR-002**: The `info` screen type content MUST include: `paragraphs: string[]`, and MAY optionally include `title?: string` (some screens have no title).
- **FR-003**: The `multiple_choice_single` screen type content MUST include: `question: string`, `options: Array<{id: string, text: string, isCorrect: boolean, feedback?: string}>`, `correctFeedback: string`. Each incorrect option has its own `feedback`; the correct option does not require individual feedback.
- **FR-004**: The `multiple_choice_multi` screen type content MUST include: `question: string`, `options: Array<{id: string, text: string, isCorrect: boolean, feedback: string}>`, `correctFeedback: string`. Each option has feedback; on incorrect submission, all mistakes (missed correct + selected incorrect) are shown stacked.
- **FR-005**: The `ordering` screen type content MUST include: `question: string`, `phrases: Array<{id: string, text: string, correctOrder: number}>`.
- **FR-006**: The `matching` screen type content MUST include: `question: string`, `pairs: Array<{leftId: string, leftText: string, rightId: string, rightText: string}>`.

#### Progress Tracking

- **FR-007**: System MUST track per-screen completion status during lesson navigation.
- **FR-008**: System MUST track per-screen correctness for exercise screens (correct/incorrect/null for info screens).
- **FR-009**: Progress dots MUST display as green (`$successLight`) for info screens, correct exercises, and completed matching exercises (regardless of incorrect attempts during matching).
- **FR-010**: Progress dots MUST display as red (`$accentSoft`) for incorrect exercise answers.
- **FR-011**: Progress dots MUST display as primary color (`$primary`) for the current screen.
- **FR-012**: Progress dots MUST display as neutral (`$border`) for upcoming/incomplete screens.

#### Exit Confirmation

- **FR-013**: System MUST display a bottom sheet confirmation when user taps the close button.
- **FR-014**: Exit confirmation sheet MUST show title "Quit lesson?" with display font styling.
- **FR-015**: Exit confirmation sheet MUST show "Continue learning" as primary button.
- **FR-016**: Exit confirmation sheet MUST show "Leave" as ghost-danger styled button.
- **FR-017**: Tapping "Continue learning" MUST dismiss the sheet and keep user on current screen.
- **FR-018**: Tapping "Leave" MUST navigate user to the lesson list screen.
- **FR-019**: Tapping the overlay/backdrop MUST dismiss the sheet (same as "Continue learning").

#### Seed Data

- **FR-020**: System MUST include seed SQL for one theory lesson with 18-22 screens on the topic of "Active Listening".
- **FR-021**: Theory lesson seed MUST follow the "Loop" rhythm: 3-5 info screens followed by 1-2 quiz screens, repeated.
- **FR-022**: System MUST include seed SQL for one practice lesson with exactly 8 exercise screens on the topic of "Active Listening".
- **FR-023**: Practice lesson seed MUST include: 3 MCQ, 2 multi-select, 2 ordering, 1 matching exercises.
- **FR-024**: All seed content MUST use valid JSONB matching the defined schemas.

#### Feedback Behavior

- **FR-025**: MCQ single: On correct answer, show `correctFeedback`. On incorrect answer, show the selected option's `feedback`.
- **FR-026**: MCQ multi: On correct answer (all correct selected, no incorrect), show `correctFeedback`. On incorrect answer, show stacked feedback for all mistakes (missed correct options + incorrectly selected options).
- **FR-027**: Ordering: On correct order, show generic success. On incorrect order, show the correct sequence as a numbered list in the feedback sheet.
- **FR-028**: Matching: No feedback sheet; success indicated by all pairs matched (green state) and Continue button enabling.
- **FR-028a**: Matching incorrect match: Flash error state (~900ms), then reset both selections. Color transitions MUST be animated: fast transition to red (~150ms), slower transition back to normal (~300ms).

#### Navigation

- **FR-029**: Completing the final screen of a lesson MUST navigate user to the lesson list screen.
- **FR-030**: Confirming exit via "Leave" button MUST navigate user to the lesson list screen.
- **FR-031**: System MUST NOT persist lesson progress between sessions; re-entering a lesson always starts from screen 1.

### Key Entities

- **Screen**: Represents a single lesson screen with `screen_type` and `content` (JSONB). Types: info, multiple_choice_single, multiple_choice_multi, ordering, matching.
- **Lesson**: Container for ordered screens. Has `lesson_type` (theory/practice).
- **LessonProgress**: Runtime state tracking completion and correctness for each screen in current lesson session.

### JSONB Content Schemas

#### Info Screen (`screen_type: 'info'`)
```typescript
interface InfoScreenContent {
  title?: string;  // Optional - some screens have no title
  paragraphs: string[];
}
```

#### MCQ Single Screen (`screen_type: 'multiple_choice_single'`)
```typescript
interface MCQSingleContent {
  question: string;
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
    feedback?: string;  // Required for incorrect options; optional for correct option
  }>;
  correctFeedback: string;  // Shown when user selects correct answer
}
```

#### MCQ Multi Screen (`screen_type: 'multiple_choice_multi'`)
```typescript
interface MCQMultiContent {
  question: string;
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
    feedback: string;  // Required for all options; shown stacked on incorrect submission
  }>;
  correctFeedback: string;  // Shown when user selects all correct and no incorrect
}
```

#### Ordering Screen (`screen_type: 'ordering'`)
```typescript
interface OrderingContent {
  question: string;
  phrases: Array<{
    id: string;
    text: string;
    correctOrder: number;
  }>;
}
```

#### Matching Screen (`screen_type: 'matching'`)
```typescript
interface MatchingContent {
  question: string;
  pairs: Array<{
    leftId: string;
    leftText: string;
    rightId: string;
    rightText: string;
  }>;
}
```

## Clarifications

### Session 2025-12-30

- Q: Is the title field required for info screens? → A: No, title is optional (some screens won't have a title)
- Q: Should lesson progress be saved when user exits mid-way? → A: No, user always starts from screen 1 when re-entering
- Q: What feedback should ordering exercises show on incorrect answer? → A: Show correct order in a numbered list in feedback sheet
- Q: How does MCQ/multi-select feedback work? → A: Each option has its own feedback; MCQ correct has no individual feedback; multi-select incorrect shows all mistakes (correct & incorrect answers) stacked
- Q: What happens on incorrect match in matching exercise? → A: Flash error briefly (~900ms), reset selections, user can retry. Animated color transitions: fast to red, slower back to normal
- Q: How is matching exercise progress dot colored? → A: Always green upon completion - wrong attempts during exercise don't affect the dot color
- Q: What topic should seed content cover? → A: Active Listening (aligns with create-theory-lesson.md prompt)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can complete a theory lesson from start to finish using seeded content in under 5 minutes.
- **SC-002**: Users can complete a practice lesson from start to finish using seeded content in under 3 minutes.
- **SC-003**: Progress dots accurately reflect screen status (completed/current/upcoming) and correctness (green/red) with 100% accuracy.
- **SC-004**: Exit confirmation sheet appears within 200ms of tapping close button.
- **SC-005**: All seeded content renders without console errors or type mismatches.
- **SC-006**: TypeScript compilation passes with strict mode enabled for all JSONB content type definitions.
