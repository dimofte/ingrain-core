# Feature Specification: Course Topic Hierarchy Reorganization

**Created**: 2026-01-12
**Status**: Draft
**Input**: User description: "Reorganize the course structure and lesson list page to add a 'topic' level between sections and lessons, replace the current lesson list with the new design, add progress indicators on the dashboard, and update the database and seed data accordingly."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Organized Lesson List with Topics (Priority: P1)

A learner navigates to the lesson list page to see the course content organized by sections and topics. Each topic card shows its title, description, and lessons (theory + exercises). The active topic is always expanded showing the current lesson to complete.

**Why this priority**: This is the core user-facing change - without the reorganized lesson list displaying topics correctly, users cannot navigate the new course structure. It's the foundation for all other functionality.

**Independent Test**: Can be fully tested by navigating to the lesson list page and verifying that topics display within sections, expand/collapse correctly, and show lesson progress indicators (dots).

**Acceptance Scenarios**:

1. **Given** a user is on the dashboard, **When** they tap the hero card to view lessons, **Then** they see the lesson list organized with section headers and topic cards within each section.
2. **Given** a user views the lesson list, **When** they see a topic card, **Then** it displays the topic title, description, status label, and progress dots representing lessons within that topic.
3. **Given** a user has an active (in-progress) topic, **When** the lesson list loads, **Then** the active topic card is automatically expanded showing all lessons with their completion status.
4. **Given** a user views a completed topic card, **When** they tap on it, **Then** the card expands to show completed lessons with replay icons.
5. **Given** a user views a locked topic card, **When** they tap on it, **Then** nothing happens (locked cards do not expand).

---

### User Story 2 - Track Progress Through Topics (Priority: P1)

A learner completes lessons within a topic and sees their progress reflected immediately. When all lessons in a topic are completed, the topic is marked complete and the next topic unlocks.

**Why this priority**: Progress tracking is essential for the learning experience - users must see their advancement through topics to stay motivated and understand what comes next.

**Independent Test**: Can be tested by completing lessons within a topic and verifying that progress updates on the topic card, the next lesson becomes active, and completing all lessons marks the topic as complete.

**Acceptance Scenarios**:

1. **Given** a user completes a lesson within a topic, **When** they return to the lesson list, **Then** that lesson shows as complete and the next lesson becomes active.
2. **Given** a user completes all lessons in a topic, **When** they return to the lesson list, **Then** the topic is marked as completed and the next topic in the section becomes active.
3. **Given** a user completes the last topic in a section, **When** they return to the lesson list, **Then** that section is marked complete and the first topic of the next section becomes active.
4. **Given** a user views their progress on a topic card, **When** they see the progress dots, **Then** completed lessons show as complete (filled), the current lesson shows as current, and remaining lessons show as locked.

---

### User Story 3 - View Course Progress on Dashboard (Priority: P2)

A learner views the dashboard and sees a visual progress indicator under the hero card showing their overall progress through the course sections and topics.

**Why this priority**: The dashboard progress indicator provides at-a-glance course completion status, but users can still use the app without it - the lesson list provides detailed progress.

**Independent Test**: Can be tested by loading the dashboard and verifying the progress bar segments correctly reflect the user's completion status across sections.

**Acceptance Scenarios**:

1. **Given** a user opens the dashboard, **When** they view the hero card area, **Then** they see a progress indicator with one bar segment per section.
2. **Given** a user has completed some sections, **When** they view the progress indicator, **Then** completed sections show as green bars.
3. **Given** a user has locked sections, **When** they view the progress indicator, **Then** locked sections show as grey bars.
4. **Given** a user is in the middle of a section (some topics complete), **When** they view the progress indicator, **Then** the current section shows as a partially-filled bar with a gradient from the completed portion.
5. **Given** a user has completed 1 of 4 topics in the current section and 2 of 6 lessons in the active topic, **When** they view the progress indicator, **Then** the section bar shows approximately 33% filled (reflecting granular lesson progress) plus a gradient for visual smoothness.

---

### User Story 4 - View Progress Indicator in Lesson List Header (Priority: P2)

A learner views the lesson list and sees a progress indicator under the course title showing their overall progress through sections.

**Why this priority**: Provides progress context within the lesson list itself, but the detailed section/topic/lesson display already communicates progress visually.

**Independent Test**: Can be tested by navigating to the lesson list and verifying the header shows the correct progress percentage and bar segments.

**Acceptance Scenarios**:

1. **Given** a user opens the lesson list, **When** they view the header, **Then** they see the course title, progress percentage, and progress bar with segments per section.
2. **Given** a user has varying section completion, **When** they view the header progress bar, **Then** segments correctly reflect completed (green), current (gradient), and locked (grey) states.

---

### User Story 5 - Display Current Topic on Dashboard (Priority: P3)

A learner views the dashboard hero card and sees the name of their current topic, giving context about where they are in the course.

**Why this priority**: Enhances dashboard context but users can still navigate via the lesson list - this is a refinement.

**Independent Test**: Can be tested by verifying the dashboard hero card displays the current topic name (not the individual lesson name).

**Acceptance Scenarios**:

1. **Given** a user is in the middle of a topic, **When** they view the dashboard hero card, **Then** they see the current topic's name and description (individual lesson name is not shown).

---

### Edge Cases

- What happens when a user has no course progress (new user)? The first topic of the first section should be marked as active, and its first lesson should be the current lesson.
- What happens when a user completes the entire course? All sections, topics, and lessons should show as completed with replay options available.
- What happens if a topic has only a theory lesson (no exercises)? The topic should still display correctly with a single lesson.
- How does the system handle a topic with the maximum number of lessons (1 theory + 5 exercises = 6 total)? The expanded card should scroll if necessary to show all lessons.
- What happens if section/topic data is incomplete or malformed? The system should gracefully handle missing descriptions or display a sensible fallback.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display course content organized as: Course → Sections → Topics → Lessons.
- **FR-002**: System MUST display section headers with section number, title, description, and status (complete/current/locked).
- **FR-003**: System MUST display topic cards within each section showing topic title, description, status label, and progress dots for lessons within that topic.
- **FR-004**: System MUST allow expanding completed topic cards to view and replay lessons.
- **FR-005**: System MUST keep the active (in-progress) topic card always expanded.
- **FR-006**: System MUST prevent locked topic cards from expanding.
- **FR-007**: System MUST display a progress indicator on the dashboard (under hero card) showing section completion with completed (green), current (gradient), and locked (grey) states.
- **FR-008**: System MUST display a progress indicator in the lesson list header (under title) with percentage and section bar segments.
- **FR-009**: System MUST calculate section progress based on completed topics and partial lesson progress within the active topic for granular user feedback.
- **FR-019**: Progress indicator bars MUST follow this logic: each section gets one bar segment; completed sections = green/success bars; locked sections = grey bars; the current (WIP) section shows as a partially blue/primary bar where the fill percentage equals (completed topics + lesson progress within active topic) / total topics in section, with an additional ~30% gradient for visual smoothness. Example: if a section has 4 topics, 1 is completed, and the active topic has 2 of 6 lessons complete, the calculation is (1 + 0.33) / 4 = 33.25%, displayed with a gradient extending to ~63%.
- **FR-010**: System MUST calculate topic progress based on completed lessons within that topic.
- **FR-011**: System MUST update progress tracking when a lesson is completed, including marking topics complete when all lessons are done.
- **FR-012**: System MUST unlock the next topic when the current topic is completed.
- **FR-013**: System MUST unlock the next section when all topics in the current section are completed.
- **FR-014**: System MUST track the user's current topic and current lesson for progress continuation.
- **FR-015**: System MUST provide consistent progress indicators that match between the dashboard and lesson list header.
- **FR-016**: System MUST automatically scroll the lesson list to show the active topic card on page load.
- **FR-017**: System MUST display appropriate navigation (back button) in the lesson list header.
- **FR-018**: System MUST support each topic containing 1 theory lesson and 0-5 exercise lessons.
- **FR-020**: Dashboard hero card MUST display the current topic's name and description (not individual lesson names).

### Key Entities

- **Course**: The overall learning course (e.g., "Active Listening"). Contains multiple sections.
- **Section**: A major division of the course with a number, title, and description. Contains multiple topics. Has status: complete, current, or locked.
- **Topic**: A learning unit within a section (displayed as expandable cards in the lesson list). Contains one theory lesson and optional exercise lessons. Has status: completed, active, or locked.
- **Lesson**: Individual learning content within a topic. Has type (theory or exercise) and status (complete, current, locked). Displayed as items within an expanded topic card.
- **User Course Progress**: Tracks user's position including current section, current topic, and current lesson.
- **Section Progress**: Number of completed topics out of total topics in a section.
- **Topic Progress**: Number of completed lessons out of total lessons in a topic.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can view and navigate the reorganized lesson list with sections, topics, and lessons within 3 seconds of page load.
- **SC-002**: Progress indicators on dashboard and lesson list header accurately reflect user progress (within 1% accuracy).
- **SC-003**: When a user completes a lesson, progress updates are reflected immediately upon returning to the lesson list (no manual refresh needed).
- **SC-004**: The active topic card is visible within the viewport within 1 second of lesson list page load (auto-scroll functionality).
- **SC-005**: 100% of existing lesson completion flows continue to work correctly with the new topic hierarchy.
- **SC-006**: The gradient progress bar correctly shows granular section completion based on lesson progress (e.g., 33% for 1/4 topics completed + 2/6 lessons in active topic).
- **SC-007**: All topic card interactions (expand/collapse/navigate) respond within 200ms of user input.
- **SC-008**: Progress state persists correctly across app sessions and page refreshes.

## Design Reference & Naming Mapping

The visual design is implemented in `components/domain/lesson-list-mock`. This design was created before the "topic" taxonomy was finalized, so **naming must be refactored** during implementation:

| Mock Component Name | New Taxonomy Term | Notes |
|---------------------|-------------------|-------|
| `Lesson` (type/interface) | **Topic** | The expandable cards in the lesson list |
| `LessonCardMock` | **TopicCard** | Component displaying a topic |
| `SubLesson` | **Lesson** | Items within an expanded topic card |
| `SubLessonItem` | **LessonItem** | Component displaying a lesson within a topic |
| `LessonStatus` | **TopicStatus** | completed/active/locked |
| `SubLessonStatus` | **LessonStatus** | complete/current/locked |

**UX Interactions to Preserve** (from mock implementation):
- Topic card expand/collapse behavior: tap on title/description area to toggle, active cards always expanded
- Clicking on lessons within an expanded card does NOT collapse the card
- Locked topic cards do not respond to taps
- Auto-scroll to show the card before the active topic on page load
- Sticky header with scroll-triggered border/shadow
- Progress dots on collapsed topic cards showing lesson completion status

## Clarifications

### Session 2026-01-12

- Q: What specific information should the dashboard hero card display? → A: Show topic name only (hide individual lesson name)

## Assumptions

- The visual design in `components/domain/lesson-list-mock` represents the final approved design.
- All UX interactions (expand/collapse, scrolling, tap behavior) from the mock must be preserved.
- The progress indicator gradient (primary color to border color over ~30% of bar width) is the correct visual treatment.
- Each topic will have exactly one theory lesson as its first lesson, followed by 0-5 exercise lessons.
- Progress flows linearly: users must complete topics in order within a section, and sections in order within a course.
- Existing lesson content (screens) does not need restructuring - only the organization hierarchy changes.
- The dashboard hero card will show the current topic name and description only (individual lesson names are not shown on the dashboard).
