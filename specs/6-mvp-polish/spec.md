# Feature Specification: MVP Release Readiness & Final Touches

**Feature Branch**: `6-mvp-polish`
**Created**: 2025-12-14
**Status**: Ready
**Source**: Migrated from BMAD Epic 6

## User Scenarios & Testing

### User Story 1 - MVP Smoke Test Checklist (Priority: P1)

As a product owner, I want a lightweight smoke test checklist, so that each release is validated quickly.

**Why this priority**: Quality gate for release.

**Independent Test**: Run checklist on new build, verify all core flows work in under 15 minutes.

**Acceptance Scenarios**:

1. **Given** new MVP build ready, **When** I run smoke test, **Then** I can validate core flows in <15 minutes
2. **Given** checklist run, **When** testing, **Then** covers: signup, login, logout, lesson flow, navigation, offline behavior
3. **Given** failure found, **When** recording, **Then** clear reproduction steps documented

**Smoke Test Checklist**:

- [ ] Sign up with Google OAuth
- [ ] Sign up with Apple OAuth
- [ ] Login with existing account
- [ ] View dashboard (streak, progress visible)
- [ ] Navigate to course map
- [ ] Start a lesson
- [ ] Complete info screen
- [ ] Complete multiple choice exercise
- [ ] See feedback (correct/incorrect)
- [ ] Complete lesson, verify progress saved
- [ ] Select homework practice
- [ ] Mark homework as practiced
- [ ] Log out
- [ ] Verify redirect to login
- [ ] Test offline: disconnect, verify cached content loads
- [ ] Test slow network: throttle, verify loading states appear

---

### User Story 2 - Polish Loading, Empty, and Error States (Priority: P1)

As a user, I want clear loading, empty, and error states, so that the app feels reliable.

**Why this priority**: Core UX quality for MVP.

**Independent Test**: Navigate all screens, verify consistent loading/empty/error states.

**Acceptance Scenarios**:

1. **Given** data loading, **When** waiting, **Then** consistent skeleton/spinner shown, no layout jumps
2. **Given** no data exists, **When** empty state shown, **Then** explains what to do next
3. **Given** error occurs, **When** error state shown, **Then** retry action available, friendly message
4. **Given** any error, **When** shown to user, **Then** NO raw error strings or stack traces

---

### User Story 3 - Welcome/Onboarding Screen (Priority: P2)

As a new user, I want to understand eql's behavior change approach, so that I have realistic expectations.

**Why this priority**: Sets expectations, can be deferred if needed.

**Independent Test**: Sign up, verify onboarding screen shows, explains philosophy, has "Start" button.

**Acceptance Scenarios**:

1. **Given** I just signed up, **When** onboarding shows, **Then** concise explanation (30 sec read)
2. **Given** onboarding content, **When** reading, **Then** emphasizes daily practice, long-term timeline
3. **Given** onboarding screen, **When** viewing, **Then** "Start First Lesson" button prominent
4. **Given** I completed onboarding, **When** I login again, **Then** onboarding is skipped

---

### User Story 4 - Notification Preferences During Onboarding (Priority: P3)

As a user, I want to set notification time during onboarding, so that reminders arrive when I'm available.

**Why this priority**: Nice-to-have, depends on onboarding.

**Independent Test**: During onboarding, set notification time, verify saved to profile.

**Acceptance Scenarios**:

1. **Given** onboarding, **When** I select notification time, **Then** time saved to profile
2. **Given** time selection, **When** submitting, **Then** permission prompt requests notification access
3. **Given** permission denied, **When** continuing, **Then** app still works, can enable later
4. **Given** onboarding, **When** viewing time picker, **Then** "Skip" option available

---

### User Story 5 - Delete Account from Settings (Priority: P1)

As a user, I want to delete my account from the settings page, so that my profile and associated data are removed when I request it.

**Why this priority**: Required for MVP release readiness and user trust.

**Independent Test**: From Settings, request deletion, confirm, verify logout and subsequent login/account access fails.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** I tap "Delete Account", **Then** I must confirm the action before deletion proceeds
2. **Given** I confirm deletion, **When** the request completes, **Then** I am signed out and see a clear completion message
3. **Given** my account is deleted, **When** I attempt to log in again, **Then** I cannot access the account
4. **Given** deletion is requested, **When** the backend processes it, **Then** user-associated data (e.g., profile, progress, homework) is deleted or anonymized per policy

---

### Edge Cases

- What happens if user dismisses onboarding mid-flow? Mark as incomplete, show again on next login.
- What happens if notification permission previously denied? Show settings link to enable.
- What happens on very slow network? Show loading states, don't timeout too quickly.

## Requirements

### Functional Requirements

- **FR-001**: Smoke test checklist MUST cover all core MVP flows
- **FR-002**: Loading states MUST use LoadingSkeleton or Spinner consistently
- **FR-003**: Empty states MUST provide actionable guidance
- **FR-004**: Error states MUST offer retry action
- **FR-005**: No raw error messages or stack traces shown to users
- **FR-006**: Onboarding MUST be skippable and remember completion
- **FR-007**: Notification setup MUST gracefully handle permission denial
- **FR-008**: All interactive elements MUST have data-testid attributes
- **FR-009**: Web build MUST pass Lighthouse performance audit (score > 80)
- **FR-010**: PWA MUST be installable from mobile browsers
- **FR-011**: Users MUST be able to request account deletion from Settings, removing associated data per policy

### Key Entities

- **User.onboarding_completed**: Boolean flag for onboarding status
- **User.notification_time**: TIME for preferred notification
- **User.notifications_enabled**: Boolean toggle

## Success Criteria

### Measurable Outcomes

- **SC-001**: Smoke test completes in under 15 minutes
- **SC-002**: Zero raw error messages visible to users
- **SC-003**: Lighthouse performance score > 80
- **SC-004**: 90%+ of users complete onboarding flow
- **SC-005**: App installable as PWA on iOS Safari and Chrome Android
