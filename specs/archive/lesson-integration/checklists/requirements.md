# Requirements Checklist: Lesson Integration

## JSONB Content Schema Requirements

- [ ] **FR-001**: TypeScript type schema defined for each screen type's JSONB content
- [ ] **FR-002**: `info` screen content schema: `paragraphs: string[]`, optional `title?: string`
- [ ] **FR-003**: `multiple_choice_single` content schema with question, options (each with optional feedback), correctFeedback
- [ ] **FR-004**: `multiple_choice_multi` content schema with question, options (each with required feedback), correctFeedback
- [ ] **FR-005**: `ordering` content schema with question, phrases with correctOrder
- [ ] **FR-006**: `matching` content schema with question, pairs with left/right items

## Progress Tracking Requirements

- [ ] **FR-007**: Per-screen completion status tracked during lesson navigation
- [ ] **FR-008**: Per-screen correctness tracked for exercise screens
- [ ] **FR-009**: Progress dots green (`$successLight`) for info screens, correct exercises, and completed matching
- [x] **FR-010**: Progress dots red (`$accentSoft`) for incorrect exercise answers
- [ ] **FR-011**: Progress dots primary color (`$primary`) for current screen
- [ ] **FR-012**: Progress dots neutral (`$border`) for upcoming/incomplete screens

## Exit Confirmation Requirements

- [ ] **FR-013**: Bottom sheet confirmation displayed when user taps close button
- [ ] **FR-014**: Exit sheet title "Quit lesson?" with display font styling
- [ ] **FR-015**: "Continue learning" primary button present
- [ ] **FR-016**: "Leave" ghost-danger styled button present
- [ ] **FR-017**: "Continue learning" dismisses sheet, keeps user on current screen
- [ ] **FR-018**: "Leave" navigates user to lesson list screen
- [ ] **FR-019**: Overlay/backdrop tap dismisses sheet

## Seed Data Requirements

- [ ] **FR-020**: Seed SQL for one theory lesson (18-22 screens) on "Active Listening"
- [ ] **FR-021**: Theory lesson follows "Loop" rhythm (3-5 info → 1-2 quiz)
- [ ] **FR-022**: Seed SQL for one practice lesson (8 exercises) on "Active Listening"
- [ ] **FR-023**: Practice lesson contains: 3 MCQ, 2 multi-select, 2 ordering, 1 matching
- [ ] **FR-024**: All seed content uses valid JSONB matching defined schemas

## Feedback Behavior Requirements

- [ ] **FR-025**: MCQ single: correct shows `correctFeedback`, incorrect shows option's `feedback`
- [ ] **FR-026**: MCQ multi: correct shows `correctFeedback`, incorrect shows stacked feedback for all mistakes
- [ ] **FR-027**: Ordering: correct shows generic success, incorrect shows numbered list of correct order
- [ ] **FR-028**: Matching: no feedback sheet, success via green state + Continue button
- [ ] **FR-028a**: Matching incorrect: flash error (~900ms), animated transitions (fast to red ~150ms, slow back ~300ms)

## Navigation Requirements

- [ ] **FR-029**: Final screen completion navigates to lesson list screen
- [ ] **FR-030**: "Leave" exit confirmation navigates to lesson list screen
- [ ] **FR-031**: No progress persistence - re-entering lesson starts from screen 1

## User Story Acceptance Criteria

### US1 - Complete a Theory Lesson
- [ ] User can tap lesson card from lesson list to enter lesson
- [ ] Progress dots show current position
- [ ] Tap-to-reveal works on information screens
- [ ] Continue button advances to next screen
- [ ] Completed info screens show green dots
- [ ] MCQ quiz screens show feedback on answer
- [ ] Final screen completion returns to lesson list

### US2 - Complete a Practice Lesson
- [ ] Correct MCQ answer results in green progress dot
- [ ] Incorrect MCQ answer results in red progress dot
- [ ] Multi-select correct answers result in green dot
- [ ] Ordering correct sequence results in green dot
- [ ] Matching completion always results in green dot (regardless of errors)
- [ ] MCQ/multi-select incorrect answers show red dot

### US3 - Exit Lesson with Confirmation
- [ ] Tapping X shows exit confirmation sheet
- [ ] "Continue learning" dismisses sheet
- [ ] "Leave" navigates to lesson list
- [ ] Overlay tap dismisses sheet

### US4 - View Lesson with Seeded Content
- [ ] Database contains seeded theory lesson on Active Listening
- [ ] Database contains seeded practice lesson on Active Listening
- [ ] Theory lesson has 18-22 screens with Loop rhythm
- [ ] Practice lesson has exactly 8 exercises (3 MCQ, 2 multi, 2 order, 1 match)
- [ ] App correctly renders seeded content

## Success Criteria Verification

- [ ] **SC-001**: Theory lesson completable in under 5 minutes
- [ ] **SC-002**: Practice lesson completable in under 3 minutes
- [ ] **SC-003**: Progress dots 100% accurate for status and correctness
- [ ] **SC-004**: Exit confirmation appears within 200ms
- [ ] **SC-005**: No console errors rendering seeded content
- [ ] **SC-006**: TypeScript strict mode passes for JSONB types
