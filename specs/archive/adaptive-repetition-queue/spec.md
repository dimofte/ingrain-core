# Feature Specification: Adaptive Exercise Repetition Queue

**Feature Branch**: `mistake-repetition` (currently checked out)
**Created**: 2026-01-01
**Status**: Draft
**Input**: User description: "Story 3.10: Implement Adaptive Exercise Repetition Queue - Failed exercises reappear in future lessons for mastery"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Immediate Retry at End of Current Lesson (Priority: P1)

A learner who answers an exercise incorrectly during a lesson is required to retry that exercise at the end of the lesson before completing it. The exercise appears with "Let's try this again" label. The learner must answer correctly (potentially after multiple attempts) to finish the lesson. This immediate retry does NOT mark the exercise as mastered - it must still be reviewed in a future lesson.

**Why this priority**: Immediate feedback and correction is essential for learning. Users shouldn't be able to finish a lesson with unresolved mistakes.

**Independent Test**: Can be fully tested by: (1) starting a lesson, (2) answering an exercise incorrectly, (3) continuing to end of lesson, (4) verifying the failed exercise appears with "Let's try this again" label, (5) answering incorrectly and verifying it repeats, (6) answering correctly and verifying lesson can now end.

**Acceptance Scenarios**:

1. **Given** a user answers an exercise incorrectly during a lesson, **When** they reach the end of the lesson, **Then** the failed exercise appears for retry with "Let's try this again" label.

2. **Given** a user is retrying a failed exercise at lesson end, **When** they answer incorrectly, **Then** the exercise repeats until they answer correctly.

3. **Given** a user correctly answers a retry exercise at lesson end, **When** the lesson completes, **Then** the exercise remains in the retry queue with `is_last_correct = false` (no mastery credit for same-lesson retry).

4. **Given** a user fails multiple exercises in a lesson, **When** they reach the end, **Then** all failed exercises appear for retry in the order they were failed.

---

### User Story 2 - Review Failed Exercise in Future Lesson (Priority: P1)

A learner who previously answered an exercise incorrectly (on a different day) starts a new lesson. The system injects 1-2 of their failed exercises into the lesson flow at natural break points. The learner completes the review exercise, and if correct, the exercise is removed from their retry queue.

**Why this priority**: This is the core spaced repetition value proposition - reinforcing learning by revisiting mistakes after a delay. Cold recall in a different context demonstrates true mastery.

**Independent Test**: Can be fully tested by: (1) completing a lesson with wrong answers on Day 1, (2) starting a new lesson on Day 2+, (3) verifying failed exercises appear with "Recap past mistake" indicator, (4) answering correctly, (5) verifying the exercise is removed from retry queue.

**Acceptance Scenarios**:

1. **Given** a user has failed exercises recorded from previous days, **When** they start a new lesson, **Then** 1-2 of those failed exercises are injected into the lesson flow.

2. **Given** a review exercise is injected into a lesson, **When** the user views the exercise screen, **Then** a "Recap past mistake" label is displayed above the exercise content.

3. **Given** a user correctly answers a review exercise in a different lesson, **When** they complete the answer, **Then** the exercise is marked as mastered (`is_last_correct = true`) and removed from the retry queue.

4. **Given** a user answers a review exercise incorrectly, **When** they complete the answer, **Then** the exercise remains in the retry queue for future lessons.

---

### User Story 3 - Same-Day Exclusion from Cross-Lesson Review (Priority: P1)

Exercises failed today are not injected as reviews into other lessons started on the same day. This ensures proper spacing between failure and review, preventing massed practice.

**Why this priority**: Spaced repetition research shows delayed recall is more effective than immediate re-testing. Same-day exclusion enforces proper learning intervals.

**Independent Test**: Can be tested by: (1) failing an exercise in lesson A, (2) starting lesson B on the same day, (3) verifying the failed exercise is NOT injected as a review.

**Acceptance Scenarios**:

1. **Given** a user fails an exercise in lesson A today, **When** they start lesson B today, **Then** that exercise is NOT injected as a cross-lesson review.

2. **Given** a user fails an exercise today, **When** they start a lesson tomorrow or later, **Then** that exercise IS eligible for cross-lesson review injection.

---

### User Story 4 - Review Exercises Positioned at Natural Break Points (Priority: P1)

Review exercises are inserted at approximately 1/3 and 2/3 through the lesson, never appearing back-to-back with each other or immediately at the start/end of the lesson.

**Why this priority**: Proper positioning ensures the learning flow isn't disrupted. Back-to-back reviews would feel overwhelming and detract from the primary lesson content.

**Independent Test**: Can be tested by starting a lesson with 2 review exercises queued, observing their positions in the progress bar, and verifying they are distributed at ~1/3 and ~2/3 positions with original lesson content between them.

**Acceptance Scenarios**:

1. **Given** a lesson has 12 original screens and 2 review exercises to inject, **When** the lesson is loaded, **Then** the first review appears around position 4-5 and the second around position 9-10 (distributed across the expanded lesson).

2. **Given** review exercises are injected, **When** the user navigates through the lesson, **Then** they never encounter two review exercises consecutively.

3. **Given** a lesson with review exercises, **When** viewing the progress indicator, **Then** it shows the total count including injected review screens.

---

### User Story 5 - Track Exercise Mistakes for Retry Queue (Priority: P1)

When a user answers any exercise incorrectly during a lesson, the system records that mistake in the retry queue. This includes the exercise content, the screen it came from, and metadata for later retrieval.

**Why this priority**: Without tracking mistakes, there's nothing to review. This is the foundational data layer that enables the entire feature.

**Independent Test**: Can be tested by completing a lesson with some incorrect answers, then querying the database to verify those exercises are stored in the retry queue with correct metadata.

**Acceptance Scenarios**:

1. **Given** a user answers an exercise incorrectly, **When** the lesson session progresses, **Then** the exercise is added to the user's retry queue with `is_last_correct = false`.

2. **Given** a user answers an exercise correctly in a cross-lesson review, **When** the answer is submitted, **Then** the retry queue entry is updated with `is_last_correct = true` (removing it from active queue).

3. **Given** the retry queue, **When** querying for exercises to review, **Then** only exercises with `is_last_correct = false` are returned.

---

### User Story 6 - Limit Reviews to Prevent Overwhelm (Priority: P2)

The system limits review exercises to a maximum of 2 per lesson, even if the user has many failed exercises in their queue. This prevents the learning session from becoming a review-only experience.

**Why this priority**: This is a UX constraint that prevents the feature from degrading the experience. Less critical than core functionality but important for user satisfaction.

**Independent Test**: Can be tested by accumulating 10+ failed exercises, starting a new lesson, and verifying only 2 review exercises are injected.

**Acceptance Scenarios**:

1. **Given** a user has 10 failed exercises in their retry queue, **When** they start a new lesson, **Then** only 2 review exercises are injected (prioritizing older mistakes first).

2. **Given** a user has only 1 failed exercise in their retry queue, **When** they start a new lesson, **Then** only 1 review exercise is injected.

3. **Given** a user has 0 failed exercises in their retry queue, **When** they start a new lesson, **Then** no review exercises are injected and the lesson proceeds with original content only.

---

### User Story 7 - Skip Review for Very Short Lessons (Priority: P3)

For lessons with fewer than 6 screens, the system does not inject review exercises, as there isn't enough content to create natural break points.

**Why this priority**: Edge case handling that improves UX for edge scenarios but isn't critical for MVP launch.

**Independent Test**: Can be tested by having failed exercises in queue, starting a 4-screen lesson, and verifying no reviews are injected.

**Acceptance Scenarios**:

1. **Given** a lesson has only 4 screens, **When** the lesson loads with reviews available, **Then** no review exercises are injected.

2. **Given** a lesson has exactly 6 screens, **When** the lesson loads with reviews available, **Then** review exercises may be injected (minimum viable length).

---

### Edge Cases

- What happens when a lesson has no exercise screens (all info screens)? Reviews are still injected since they provide exercise practice.
- What happens when the same exercise is failed multiple times across lessons? It remains in the queue with updated attempt count; multiple failures don't create duplicate entries.
- What happens if all retry queue exercises belong to the current lesson? Exercises from the current lesson are not injected as reviews (they will be encountered naturally).
- How does the system handle exercises from deleted/modified lessons? The retry queue stores exercise content directly, so original lesson changes don't affect queued reviews.
- What if all eligible exercises were failed today? No cross-lesson reviews are injected (same-day exclusion applies).
- What if user exits lesson before completing same-lesson retries? Lesson is not marked complete; exercises remain in retry queue.

#### Edge Case Acceptance Criteria

1. **Exercise from current lesson**: **Given** a user's retry queue contains an exercise from lesson X, **When** they start lesson X, **Then** that exercise is not injected as a cross-lesson review (it's part of the natural flow).

2. **Duplicate prevention**: **Given** a user fails the same exercise twice, **When** the retry queue is queried, **Then** only one entry exists for that exercise (updated with latest attempt data).

3. **Selection priority**: **Given** a user has 10 exercises in retry queue from different days, **When** review exercises are selected, **Then** older mistakes are prioritized (FIFO ordering).

4. **All exercises same-day**: **Given** a user's retry queue contains only exercises failed today, **When** they start a new lesson, **Then** no cross-lesson reviews are injected.

## Requirements *(mandatory)*

### Functional Requirements

#### Retry Queue Data Management

- **FR-001**: System MUST create and maintain a `user_exercise_mistakes` table to store failed exercise attempts.
- **FR-002**: System MUST record the following for each failed exercise: user_id, original screen_id, exercise content (JSONB snapshot), created_at, is_last_correct (boolean), lesson_id (to identify source lesson).
- **FR-003**: System MUST update `is_last_correct = true` ONLY when a user correctly answers a previously failed exercise during cross-lesson review (different lesson, different day). Same-lesson retries do NOT grant mastery.
- **FR-004**: System MUST NOT create duplicate retry queue entries for the same exercise; subsequent failures update the existing entry.
- **FR-005**: System MUST include a database index on `(user_id, is_last_correct)` to optimize queue queries.
- **FR-005a**: System MUST NOT record mistakes or update retry queue entries when a lesson is accessed in review mode (consequence-free practice).

#### Same-Lesson Immediate Retry

- **FR-006**: System MUST append all exercises failed during a lesson to the end of that lesson for immediate retry.
- **FR-007**: System MUST display "Let's try this again" text above exercises during same-lesson retry.
- **FR-008**: System MUST require the user to answer each retry exercise correctly before the lesson can be completed.
- **FR-009**: System MUST allow unlimited retry attempts for same-lesson exercises until correct.
- **FR-010**: Same-lesson retry success MUST NOT update `is_last_correct` - the exercise remains in the retry queue for future cross-lesson review.

#### Cross-Lesson Review Injection

- **FR-011**: System MUST inject a maximum of 2 review exercises per lesson.
- **FR-012**: System MUST select review exercises prioritizing older mistakes first (FIFO ordering by created_at).
- **FR-013**: System MUST position review exercises at approximately 1/3 and 2/3 through the lesson (never back-to-back).
- **FR-014**: System MUST skip review injection for lessons with fewer than 6 screens.
- **FR-015**: System MUST NOT inject exercises that belong to the current lesson being started.
- **FR-016**: System MUST NOT inject exercises that were failed on the same calendar day (same-day exclusion).

#### Visual Indication

- **FR-017**: System MUST display "Recap past mistake" text above cross-lesson review exercises.
- **FR-018**: System MUST display "Let's try this again" text above same-lesson retry exercises.
- **FR-019**: Both indicators MUST use accent color styling with 0.8125rem font size.
- **FR-020**: Both indicators MUST be positioned below the progress bar with appropriate spacing (margin-top: -12px, margin-bottom: 8px).

#### Progress Integration

- **FR-021**: The lesson progress indicator MUST include injected cross-lesson review screens in the total screen count.
- **FR-022**: Same-lesson retry screens appear AFTER the original lesson screens in the progress indicator.
- **FR-023**: Cross-lesson review exercise results (correct/incorrect) MUST update the retry queue immediately upon answer submission.
- **FR-024**: Review exercise progress dots MUST use the same coloring rules as regular exercises (green for correct, red for incorrect).

### Key Entities

- **UserExerciseMistake**: Stores failed exercise attempts for a user. Contains user_id (FK), screen_id (FK to original screen), lesson_id (FK to source lesson), content (JSONB snapshot of exercise), created_at, is_last_correct (boolean), attempt_count (integer).
- **ReviewExercise**: Runtime representation of an injected review exercise within a lesson session. Contains original mistake reference, position in lesson flow, review type (same-lesson vs cross-lesson), and visual indicator flag.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users who complete cross-lesson review exercises correctly see those exercises removed from their retry queue within 1 second of answer submission.
- **SC-002**: Cross-lesson review exercises appear at natural break points (positions 25%-40% and 60%-75% through the lesson) in 95% of cases.
- **SC-003**: No user encounters more than 2 cross-lesson review exercises in a single lesson session.
- **SC-004**: The "Recap past mistake" indicator is visible for 100% of cross-lesson review exercises.
- **SC-005**: The "Let's try this again" indicator is visible for 100% of same-lesson retry exercises.
- **SC-006**: Users with empty retry queues experience no visible change to their lesson flow.
- **SC-007**: Lesson loading time increases by no more than 100ms when injecting review exercises (compared to lessons without reviews).
- **SC-008**: 100% of exercises failed today are excluded from cross-lesson review injection on the same day.

## Clarifications

### Session 2026-01-01

- Q: What is the mastery threshold for removing an exercise from the retry queue? → A: Single correct answer in cross-lesson review removes from queue (simple MVP approach)
- Q: Should review mode (Story 4.10) affect the retry queue? → A: No, review mode does NOT affect the retry queue (consistent with Story 4.10's consequence-free design)
- Q: Should there be priority weighting for review exercise selection? → A: Yes, prioritize older mistakes first (FIFO ordering)
- Q: Should failed exercises be retried in the same lesson? → A: Yes, at the end of the lesson with "Let's try this again" label; must retry until correct; does NOT grant mastery
- Q: When can failed exercises appear as cross-lesson reviews? → A: Only on a different day (same-day exclusion prevents massed practice)
- Q: What label for same-lesson retry vs cross-lesson review? → A: "Let's try this again" for same-lesson, "Recap past mistake" for cross-lesson
