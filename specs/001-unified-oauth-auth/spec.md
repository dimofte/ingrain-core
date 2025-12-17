# Feature Specification: Unified OAuth Authentication

**Feature Branch**: `001-unified-oauth-auth`
**Created**: 2025-12-16
**Status**: Draft
**Input**: User description: "Unify Authentication Screen with OAuth Providers"

## Clarifications

### Session 2025-12-16

- Q: What happens when a user with an existing Google account uses Apple "Hide My Email" with a relay address? → A: Create separate account (relay email treated as unique identity)
- Q: Should existing email/password authentication be removed, retained, or modified? → A: Remove for users, keep only what's necessary for E2E testing
- Q: Should rate limiting be applied to authentication attempts from the app side? → A: No app-side rate limiting (rely on OAuth provider limits only)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - First-Time User Sign-Up via OAuth (Priority: P1)

A new user discovers the app and wants to start using it immediately without creating a password. They see a single, clean authentication screen with OAuth provider buttons and can authenticate with their existing Google or Apple account. The system automatically creates their user profile and redirects them to start their learning journey.

**Why this priority**: This is the primary entry point for all new users. Without this working, no one can start using the app. It removes friction from the sign-up process and increases conversion rates by eliminating password creation.

**Independent Test**: Can be fully tested by clicking "Continue with Google" on the auth screen, completing Google OAuth flow, and verifying the user is redirected to the dashboard with a new account created. Delivers immediate value by allowing new users to access the app.

**Acceptance Scenarios**:

1. **Given** I am a new user on the authentication screen, **When** I tap "Continue with Google" and complete the Google OAuth flow successfully, **Then** my user account is automatically created and I am redirected to the dashboard
2. **Given** I am a new user on the authentication screen, **When** I view the available options, **Then** I see "Continue with Google" button and may see "Continue with Apple" button if enabled, but no separate "Sign Up" or "Login" distinction
3. **Given** I just created an account via OAuth, **When** I close the app and reopen it, **Then** my session persists and I am automatically logged in

---

### User Story 2 - Returning User Authentication via OAuth (Priority: P1)

A returning user wants to access their account quickly without remembering a password. They use the same authentication screen and OAuth provider they used originally. The system recognizes their existing account and logs them in directly to the dashboard, maintaining their progress and settings.

**Why this priority**: Equally critical as first-time sign-up because returning users must be able to access their accounts. Without this, user retention is impossible. This eliminates password reset flows and reduces support burden.

**Independent Test**: Can be fully tested by having an existing user click "Continue with Google", complete OAuth flow, and verify they are logged into their existing account (not creating a duplicate). Delivers value by providing frictionless access for returning users.

**Acceptance Scenarios**:

1. **Given** I am a returning user with an existing account linked to my Google account, **When** I tap "Continue with Google" and complete the OAuth flow, **Then** I am logged into my existing account and redirected to the dashboard
2. **Given** I am logged in via OAuth, **When** I close the app and reopen it within 30 days, **Then** my session is automatically restored without requiring re-authentication
3. **Given** I am a returning user, **When** I authenticate via OAuth, **Then** I proceed directly to the dashboard without any onboarding screens

---

### User Story 3 - Apple OAuth Authentication (Priority: P2)

A user who prefers Apple's privacy-focused authentication wants to use "Sign in with Apple". When Apple OAuth is enabled, they see the "Continue with Apple" button alongside Google. When disabled, the button is hidden without affecting other authentication methods. The flow works seamlessly on both web and native platforms.

**Why this priority**: Important for iOS users and privacy-conscious users, but secondary to Google OAuth which has broader reach. Can be delivered after P1 stories are working. Adds user choice and improves iOS ecosystem integration.

**Independent Test**: Can be fully tested by toggling the Apple OAuth feature flag, verifying the button appears/disappears appropriately, and completing the "Continue with Apple" flow on an iOS device. Delivers value by providing Apple users with their preferred authentication method.

**Acceptance Scenarios**:

1. **Given** Apple OAuth is enabled, **When** I view the authentication screen, **Then** I see "Continue with Apple" button alongside "Continue with Google"
2. **Given** Apple OAuth is disabled, **When** I view the authentication screen, **Then** the Apple button is hidden but Google authentication still works normally
3. **Given** I tap "Continue with Apple" and complete the Apple OAuth flow, **When** Apple provides limited email information, **Then** my account is still created successfully with the available information

---

### Edge Cases

- What happens when a user denies OAuth permissions during the flow?
  - System shows friendly error message explaining permissions are required to create/access account
  - User can retry authentication or contact support

- What happens when OAuth provider returns an error (network timeout, provider downtime)?
  - System detects the error and shows user-friendly message: "Unable to connect to [Provider]. Please try again."
  - Retry button is prominently displayed

- What happens when a user tries to authenticate with Google after previously using Apple (or vice versa) with the same email?
  - System detects matching email addresses and links the new OAuth provider to existing account
  - User is logged into their existing account with confirmation message

- What happens when a user's OAuth session expires after 30 days?
  - System detects expired session on app launch
  - User is redirected to authentication screen to re-authenticate
  - After successful OAuth flow, user returns to their previous state

- What happens when a user closes the OAuth popup/window before completing authentication?
  - System detects incomplete flow and remains on authentication screen
  - No error message shown (user intentionally cancelled)
  - User can retry authentication when ready

- What happens when a user with an existing Google account signs in with Apple using "Hide My Email"?
  - Apple's relay email (e.g., `abc123@privaterelay.appleid.com`) is treated as a unique identity
  - A new separate account is created for this relay email
  - No automatic linking occurs between accounts with different email addresses
  - Users who want a single account should use their real email with Apple or use the same provider consistently

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a single unified authentication screen with no distinction between "Sign Up" and "Login" flows
- **FR-002**: System MUST display "Continue with Google" button on the authentication screen at all times
- **FR-003**: System MUST display "Continue with Apple" button when Apple OAuth is enabled via feature flag
- **FR-004**: System MUST hide "Continue with Apple" button when Apple OAuth is disabled without affecting other authentication methods
- **FR-005**: System MUST automatically create a new user account when a user completes OAuth flow for the first time
- **FR-006**: System MUST automatically log in existing users when they complete OAuth flow with previously linked account
- **FR-007**: System MUST persist user sessions for 30 days after successful OAuth authentication
- **FR-008**: System MUST automatically restore user sessions within 30 days without requiring re-authentication
- **FR-009**: System MUST redirect users to the dashboard after successful authentication (both new and returning users)
- **FR-010**: System MUST handle OAuth callback routing correctly for both web and native platforms
- **FR-011**: System MUST display user-friendly error messages when OAuth permissions are denied
- **FR-012**: System MUST display user-friendly error messages when OAuth provider is unavailable or returns errors
- **FR-013**: System MUST provide a retry mechanism when OAuth authentication fails
- **FR-014**: System MUST detect and link multiple OAuth providers when email addresses exactly match across providers (Apple "Hide My Email" relay addresses are treated as unique identities and create separate accounts)
- **FR-015**: System MUST detect expired sessions (>30 days) and require re-authentication
- **FR-016**: System MUST handle incomplete OAuth flows (user cancels) gracefully without showing errors
- **FR-017**: System MUST store minimal user information received from OAuth providers (email, name, OAuth provider ID)
- **FR-018**: System MUST redirect unauthenticated users attempting to access protected routes to the authentication screen
- **FR-019**: System MUST NOT display email/password authentication options to end users (OAuth-only for production users)
- **FR-020**: System MUST retain email/password authentication capability for E2E test automation only (not exposed in user-facing UI)

### Out of Scope

- Email/password sign-up or login UI for end users (removed in favor of OAuth-only)
- Password reset flows (not needed with OAuth-only)
- Email verification flows (OAuth providers handle identity verification)
- Manual account linking UI (users must use consistent providers or real email addresses)
- App-side rate limiting for authentication attempts (OAuth providers handle abuse protection)

### Key Entities

- **User**: Represents an authenticated user account with OAuth provider linkage
  - Email address (from OAuth provider)
  - Display name (from OAuth provider)
  - OAuth provider identifier (Google, Apple)
  - OAuth provider user ID
  - Account creation timestamp
  - Last login timestamp
  - Session expiration date (30 days from last login)
  - Profile preferences and progress (linked from other epics)

- **OAuth Session**: Represents an active authentication session
  - User reference
  - Session token
  - Created timestamp
  - Expiration timestamp (30 days from creation)
  - OAuth provider used for authentication
  - Refresh token (for session renewal)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can complete authentication (both new sign-up and returning login) in under 30 seconds from landing on the auth screen
- **SC-002**: Authentication success rate exceeds 95% for users who complete the OAuth provider flow (excluding user-cancelled attempts)
- **SC-003**: Zero duplicate accounts are created when users switch between OAuth providers with the same email address
- **SC-004**: Session persistence works for 100% of users who return within 30 days (no unexpected logouts)
- **SC-005**: When Apple OAuth is disabled, Google OAuth continues to work for 100% of authentication attempts
- **SC-006**: Error messages are displayed for 100% of failed authentication attempts with clear guidance on next steps
- **SC-007**: User satisfaction with authentication process exceeds 90% (measured via post-auth survey or NPS)
