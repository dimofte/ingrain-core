# Story 2.1: Implement Sign Up Flow with Supabase Auth

Status: ready-for-dev
Epic: 2 - User Authentication & Onboarding
Story Key: 2-1-implement-sign-up-flow-with-supabase-auth

---

## Story

As a new user,
I want to create an account with email and password,
So that I can save my progress and access the app across sessions.

---

## Acceptance Criteria

1. **Given** I am on the signup screen
   **When** I enter valid email and password (minimum 8 characters)
   **Then** Supabase Auth creates my account

2. **Given** I submit the signup form
   **When** account creation is successful
   **Then** I receive an email verification link (optional for MVP, can be enabled later)

3. **Given** signup is successful
   **When** account is created
   **Then** I am automatically logged in after signup

4. **Given** signup is successful
   **When** Supabase triggers fire
   **Then** My user record is created in the `users` table with initialized streaks

5. **Given** I am logged in after signup
   **When** I am redirected
   **Then** I am redirected to the dashboard

6. **Given** I enter invalid data
   **When** I submit the form
   **Then** Validation errors are shown (duplicate email, weak password, passwords don't match)

---

## Implementation Status

### Already Implemented

| Component | Status | Location |
|-----------|--------|----------|
| Signup screen UI | Done | `app/(auth)/signup.tsx` |
| Email/password inputs | Done | With `data-testid` attributes |
| Password confirmation | Done | Checks passwords match |
| Min 8 char validation | Done | Client-side check |
| Supabase `signUp()` call | Done | Using `supabase.auth.signUp()` |
| Database trigger | Done | `handle_new_user()` creates user profile |
| Streaks initialization | Done | Trigger also creates `user_streaks` row |
| Error display | Done | Shows `authError.message` |
| Link to login page | Done | Uses Expo Router Link |

### Remaining Work

| Task | Priority | Notes |
|------|----------|-------|
| Add password visibility toggle | Should | UX improvement per architecture |
| Add loading skeleton | Should | Per architecture patterns |
| Improve error messages | Should | Map Supabase errors to user-friendly text |
| Update post-signup redirect to dashboard | Must | Onboarding screen is deferred |
| Add E2E test | Must | Per architecture testing requirements |
| Add unit test | Should | Test form validation logic |

---

## Tasks / Subtasks

- [ ] **Task 1: Add Password Visibility Toggle** (AC: #1)
  - [ ] 1.1 Add `showPassword` state to component
  - [ ] 1.2 Add eye icon button to password input
  - [ ] 1.3 Add eye icon button to confirm password input
  - [ ] 1.4 Add `data-testid="password-toggle"` to toggle buttons

- [ ] **Task 2: Improve Error Handling** (AC: #6)
  - [ ] 2.1 Create error message mapping for Supabase auth errors
  - [ ] 2.2 Handle "User already registered" error specifically
  - [ ] 2.3 Handle network errors gracefully
  - [ ] 2.4 Use Toast component for non-inline errors (optional)

- [ ] **Task 3: Add Loading States** (AC: #1)
  - [ ] 3.1 Disable form inputs during submission
  - [ ] 3.2 Show Spinner component in button during loading
  - [ ] 3.3 Prevent double-submission

- [ ] **Task 4: Redirect to Dashboard After Signup** (AC: #5)
  - [ ] 4.1 Replace `router.replace('/(auth)/onboarding')` with `router.replace('/(tabs)')`
  - [ ] 4.2 Ensure this aligns with auth guard behavior on app start

- [ ] **Task 5: Add Tests** (AC: all)
  - [ ] 5.1 Create `app/(auth)/signup.test.tsx` unit test
  - [ ] 5.2 Test form validation (empty fields, password mismatch, short password)
  - [ ] 5.3 Create `e2e/tests/auth/signup.spec.ts` E2E test
  - [ ] 5.4 Test successful signup flow
  - [ ] 5.5 Test error scenarios

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/epics.md#Story-2.1] - Original story requirements
- [Source: docs/architecture.md#Authentication-&-Security] - Supabase Auth patterns
- [Source: docs/project-context.md#Loading-States] - Standard loading components

**Existing Implementation Analysis:**
	The signup flow is 90% complete. The core functionality works:
	- Form submits to Supabase
	- Database trigger creates user profile and streaks
	- Redirect behavior needs updating now that onboarding is deferred

### Technical Requirements

**Error Message Mapping:**
```typescript
const getErrorMessage = (error: AuthError): string => {
  switch (error.message) {
    case 'User already registered':
      return 'An account with this email already exists';
    case 'Password should be at least 6 characters':
      return 'Password must be at least 8 characters';
    default:
      return 'Unable to create account. Please try again.';
  }
};
```

**Password Visibility Toggle Pattern:**
```tsx
import { Eye, EyeOff } from '@tamagui/lucide-icons';

const [showPassword, setShowPassword] = useState(false);

<XStack position="relative">
  <Input
    secureTextEntry={!showPassword}
    data-testid="password-input"
    // ... other props
  />
  <Button
    position="absolute"
    right={0}
    onPress={() => setShowPassword(!showPassword)}
    data-testid="password-toggle"
    chromeless
  >
    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
  </Button>
</XStack>
```

**E2E Test Template:**
```typescript
// e2e/tests/auth/signup.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Sign Up', () => {
  test('user can create account with valid credentials', async ({ page }) => {
    await page.goto('/(auth)/signup');

    const testEmail = `test+${Date.now()}@example.com`;

    await page.fill('[data-testid="email-input"]', testEmail);
    await page.fill('[data-testid="password-input"]', 'testpassword123');
    await page.fill('[data-testid="confirm-password-input"]', 'testpassword123');
    await page.click('[data-testid="signup-button"]');

	    // Should redirect to dashboard
	    await expect(page).toHaveURL(/.*\\(tabs\\).*/);
  });

  test('shows error for mismatched passwords', async ({ page }) => {
    await page.goto('/(auth)/signup');

    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.fill('[data-testid="confirm-password-input"]', 'different123');
    await page.click('[data-testid="signup-button"]');

    await expect(page.getByTestId('error-toast')).toContainText('Passwords do not match');
  });
});
```

### Database Trigger (Already Exists)

The `handle_new_user()` trigger in `supabase/migrations/20251209182146_initial_schema.sql` automatically:
1. Creates row in `public.users` with id, email, display_name
2. Creates row in `public.user_streaks` for streak tracking

**No additional database work needed.**

### File Structure

```
app/(auth)/
├── signup.tsx          # Already exists - needs minor updates
├── signup.test.tsx     # To be created
├── login.tsx           # Already exists
├── onboarding.tsx      # Exists, but onboarding story is deferred
└── _layout.tsx         # Already exists

e2e/tests/auth/
└── signup.spec.ts      # To be created
```

### Previous Story Intelligence

**From Story 1.7 (CI/CD - Pending):**
- E2E tests will run via Playwright in GitHub Actions
- Use `data-testid` convention consistently
- Tests should use unique emails with timestamps to avoid conflicts

**Existing Patterns in Codebase:**
- `data-testid` already used in signup.tsx: `email-input`, `password-input`, `confirm-password-input`, `signup-button`, `error-toast`
- Tamagui components used consistently
- Error displayed inline via Text component

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/epics.md` (Story 2.1 requirements)
- `docs/architecture.md` (Auth patterns)
- `app/(auth)/signup.tsx` (Existing implementation)
- `lib/supabase.ts` (Supabase client config)
- `stores/useAuthStore.ts` (Auth state management)
- `supabase/migrations/20251209182146_initial_schema.sql` (Database trigger)

### Agent Model Used

Claude Opus 4.5

### Completion Notes List

_To be populated during implementation_

---

## File List

**Files to Update:**
- `app/(auth)/signup.tsx` - Add password visibility toggle, improve error handling

**Files to Create:**
- `app/(auth)/signup.test.tsx` - Unit tests for signup form
- `e2e/tests/auth/signup.spec.ts` - E2E tests for signup flow (after Story 1.7 creates e2e structure)

## Change Log

- 2025-12-11: Story created by create-story workflow. Identified that signup flow is ~90% complete with minor UX improvements and tests remaining.
