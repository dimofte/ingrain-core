# Feature Specification: User Authentication & Onboarding

**Feature Branch**: `2-auth`
**Created**: 2025-12-14
**Status**: Ready
**Source**: Migrated from BMAD Epic 2 (updated: social auth replaces email/password)

## User Scenarios & Testing

### User Story 1 - Sign Up with Social Auth (Priority: P1)

As a new user, I want to create an account using Google or Apple sign-in, so that I can save my progress without creating another password.

**Why this priority**: Account creation is the entry point for all users.

**Independent Test**: Tap Google/Apple button, complete OAuth flow, verify user record created.

**Acceptance Scenarios**:

1. **Given** I am on the signup screen, **When** I tap "Continue with Google", **Then** Google OAuth flow initiates, account is created in Supabase Auth, user record created in database, I am logged in automatically
2. **Given** I am on the signup screen, **When** I tap "Continue with Apple", **Then** Apple OAuth flow initiates, account is created, I am logged in automatically
3. **Given** I already have an account, **When** I try to sign up with same provider, **Then** I am logged into existing account (not duplicate created)

---

### User Story 2 - Login with Social Auth (Priority: P1)

As a returning user, I want to log in using Google or Apple, so that I can access my progress quickly.

**Why this priority**: Returning user access is critical for retention.

**Independent Test**: Tap Google/Apple button, verify redirect to dashboard with progress intact.

**Acceptance Scenarios**:

1. **Given** I am on the login screen, **When** I tap "Continue with Google", **Then** Google OAuth flow completes, session is established, I am redirected to dashboard
2. **Given** I am on the login screen, **When** I use different provider than signup, **Then** clear error message shown ("No account found with this provider")
3. **Given** OAuth flow fails, **When** error occurs, **Then** user-friendly error message displayed, retry option available

---

### User Story 3 - Session Persistence (Priority: P1)

As a user, I don't want to log in every time I open the app, so that I can start learning immediately.

**Why this priority**: Friction-free daily access is essential for habit formation.

**Independent Test**: Log in, close app, reopen after 24 hours, verify still logged in.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** I close and reopen app within 30 days, **Then** I remain logged in automatically
2. **Given** my session is active, **When** app opens, **Then** session refreshes silently via Supabase onAuthStateChange
3. **Given** session is expired, **When** I open app, **Then** I am redirected to login screen

---

### User Story 4 - Logout (Priority: P2)

As a user, I want to log out of my account, so that I can secure my progress on shared devices.

**Why this priority**: Security feature, lower priority than core auth flow.

**Independent Test**: Tap logout, verify session cleared, redirected to login.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** I tap logout in settings, **Then** Supabase session cleared, local storage cleared, redirected to login
2. **Given** I logged out, **When** I try to access protected routes, **Then** I am redirected to login

---

### Edge Cases

- What happens when user denies OAuth permission? Show friendly error with retry option.
- What happens when network fails during OAuth? Queue retry, show offline message.
- What happens when Apple hides email? Use Apple's relay email, still create account.

## Requirements

### Functional Requirements

- **FR-001**: System MUST support Google OAuth sign-in via Supabase Auth
- **FR-002**: System MUST support Apple OAuth sign-in via Supabase Auth
- **FR-003**: System MUST NOT support email/password authentication (social only)
- **FR-004**: System MUST persist session for 30 days
- **FR-005**: System MUST automatically refresh session on app open
- **FR-006**: System MUST store session in expo-secure-store (native) and localStorage (web)
- **FR-007**: System MUST create user profile record on first sign-in
- **FR-008 (DEFERRED / REFERENCE ONLY)**: System MUST handle account linking (same email, different providers)
- **FR-009**: Auth guards MUST redirect unauthenticated users to login
- **FR-010**: Logout MUST clear all local data and query cache

**Deferred note (FR-008)**: For MVP, provider account linking is not implemented (duplicates may exist). If a user tries to log in with a different provider than they originally used, the app will show a clear error message. See `/Users/bogdan/eql/ui/specs/002-2-auth/research.md`.

### Key Entities

- **User**: id (from Supabase Auth), email, display_name, auth_provider
- **Session**: JWT token, refresh token, expiry

## Success Criteria

### Measurable Outcomes

- **SC-001**: Users complete sign-up in under 30 seconds (OAuth flow)
- **SC-002**: 95% of returning users access dashboard without re-authenticating
- **SC-003**: Auth errors show user-friendly messages (no technical jargon)
- **SC-004**: Session persists across app updates
