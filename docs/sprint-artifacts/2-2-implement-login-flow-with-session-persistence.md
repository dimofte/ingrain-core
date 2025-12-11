# Story 2.2: Implement Login Flow with Session Persistence

Status: ready-for-dev
Epic: 2 - User Authentication & Onboarding
Story Key: 2-2-implement-login-flow-with-session-persistence

---

## Story

As a returning user,
I want to log in with my email and password,
So that I can access my progress and continue learning.

---

## Acceptance Criteria

1. **Given** I am on the login screen
   **When** I enter correct email and password
   **Then** Supabase Auth authenticates me

2. **Given** login is successful
   **When** session is created
   **Then** My session is persisted for 30 days (Supabase default)

3. **Given** login is successful
   **When** I am authenticated
   **Then** I am redirected to the dashboard

4. **Given** I enter invalid credentials
   **When** I submit the form
   **Then** Invalid credentials show clear error message ("Invalid email or password")

5. **Given** I have a valid session
   **When** I reopen the app within 30 days
   **Then** Session automatically refreshes on app reopen

6. **Given** I am on the login screen
   **When** I want to create an account
   **Then** A link to the signup page is visible

---

## Implementation Status

### Already Implemented

| Component | Status | Location |
|-----------|--------|----------|
| Login screen UI | Done | `app/(auth)/login.tsx` |
| Email/password inputs | Done | With `data-testid` attributes |
| Supabase `signInWithPassword()` | Done | Using `supabase.auth.signInWithPassword()` |
| Session persistence | Done | Configured in `lib/supabase.ts` with AsyncStorage |
| Auth state management | Done | `stores/useAuthStore.ts` |
| Auto-refresh on app load | Done | `app/_layout.tsx` calls `getSession()` + `onAuthStateChange()` |
| Auth guard redirect | Done | Redirects to `/(tabs)` on successful auth |
| Error display | Done | Shows "Invalid email or password" |
| Link to signup page | Done | Uses Expo Router Link |
| Loading state | Done | Button shows "Signing in..." |

### Remaining Work

| Task | Priority | Notes |
|------|----------|-------|
| Add password visibility toggle | Should | UX improvement for consistency with signup |
| Add "Forgot password?" link | Low | Per epics: "future feature" |
| Add E2E test | Must | Per architecture testing requirements |
| Add unit test | Should | Test form validation and error handling |
| Improve loading UX | Could | Use Spinner component instead of text |

---

## Tasks / Subtasks

- [ ] **Task 1: Add Password Visibility Toggle** (AC: #1)
  - [ ] 1.1 Add `showPassword` state to component
  - [ ] 1.2 Add eye icon button to password input
  - [ ] 1.3 Add `data-testid="password-toggle"` to toggle button

- [ ] **Task 2: Add "Forgot Password?" Link (Future Feature)** (Optional)
  - [ ] 2.1 Add placeholder link below form
  - [ ] 2.2 Link to `/(auth)/forgot-password` (to be implemented later)
  - [ ] 2.3 Style as muted text link

- [ ] **Task 3: Improve Loading UX** (AC: #1)
  - [ ] 3.1 Import Spinner component from `@/components/ui`
  - [ ] 3.2 Replace "Signing in..." text with Spinner
  - [ ] 3.3 Disable inputs during loading

- [ ] **Task 4: Add Tests** (AC: all)
  - [ ] 4.1 Create `app/(auth)/login.test.tsx` unit test
  - [ ] 4.2 Test form validation (empty fields)
  - [ ] 4.3 Test error display for invalid credentials
  - [ ] 4.4 Create `e2e/tests/auth/login.spec.ts` E2E test
  - [ ] 4.5 Test successful login flow
  - [ ] 4.6 Test session persistence (refresh page, still logged in)

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/epics.md#Story-2.2] - Original story requirements
- [Source: docs/architecture.md#Authentication-&-Security] - Supabase Auth patterns
- [Source: docs/architecture.md#Process-Patterns] - Loading states

**Existing Implementation Analysis:**
The login flow is ~95% complete. All core functionality works:
- Form submits to Supabase
- Session is persisted via AsyncStorage
- Auth state is managed via Zustand
- Auto-refresh via `onAuthStateChange()` listener
- Auth guard handles redirects

### Technical Requirements

**Session Persistence (Already Configured):**
```typescript
// lib/supabase.ts - Already exists
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,        // Persists session to device
    autoRefreshToken: true,       // Auto-refreshes JWT before expiry
    persistSession: true,         // Enables persistence
    detectSessionInUrl: false,    // Disabled for native apps
  },
});
```

**Auth State Sync (Already Configured):**
```typescript
// app/_layout.tsx - Already exists
useEffect(() => {
  // Check current session on mount
  supabase.auth.getSession().then(({ data: { session } }) => {
    setSession(session);
    setUser(session?.user ?? null);
    setLoading(false);
  });

  // Subscribe to auth changes
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    }
  );

  return () => subscription.unsubscribe();
}, []);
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
// e2e/tests/auth/login.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Login', () => {
  test('user can log in with valid credentials', async ({ page }) => {
    await page.goto('/(auth)/login');

    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'testpassword123');
    await page.click('[data-testid="login-button"]');

    // Should redirect to dashboard/tabs
    await expect(page).toHaveURL(/.*tabs/);
  });

  test('shows error for invalid credentials', async ({ page }) => {
    await page.goto('/(auth)/login');

    await page.fill('[data-testid="email-input"]', 'wrong@example.com');
    await page.fill('[data-testid="password-input"]', 'wrongpassword');
    await page.click('[data-testid="login-button"]');

    await expect(page.getByTestId('error-toast')).toContainText('Invalid email or password');
  });

  test('session persists after page reload', async ({ page }) => {
    // First login
    await page.goto('/(auth)/login');
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'testpassword123');
    await page.click('[data-testid="login-button"]');
    await expect(page).toHaveURL(/.*tabs/);

    // Reload page
    await page.reload();

    // Should still be on tabs (authenticated)
    await expect(page).toHaveURL(/.*tabs/);
  });
});
```

### Supabase Session Duration

Supabase Auth default session:
- Access token expires in 1 hour
- Refresh token valid for 30 days (configurable in Supabase dashboard)
- `autoRefreshToken: true` handles automatic refresh

**No additional configuration needed for 30-day persistence.**

### File Structure

```
app/(auth)/
├── login.tsx           # Already exists - needs minor updates
├── login.test.tsx      # To be created
├── signup.tsx          # Already exists
├── onboarding.tsx      # Already exists
└── _layout.tsx         # Already exists

e2e/tests/auth/
└── login.spec.ts       # To be created
```

### Previous Story Intelligence

**From Story 2.1 (Signup):**
- Password visibility toggle should match signup pattern
- Error display uses inline Text component
- `data-testid` convention already established

**Existing Patterns in Codebase:**
- `data-testid` already used: `email-input`, `password-input`, `login-button`, `error-toast`
- Tamagui components used consistently
- Auth guard pattern in root layout

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/epics.md` (Story 2.2 requirements)
- `docs/architecture.md` (Auth and session patterns)
- `app/(auth)/login.tsx` (Existing implementation)
- `app/_layout.tsx` (Auth guard and session sync)
- `lib/supabase.ts` (Supabase client config)
- `stores/useAuthStore.ts` (Auth state management)

### Agent Model Used

Claude Opus 4.5

### Completion Notes List

_To be populated during implementation_

---

## File List

**Files to Update:**
- `app/(auth)/login.tsx` - Add password visibility toggle, improve loading UX

**Files to Create:**
- `app/(auth)/login.test.tsx` - Unit tests for login form
- `e2e/tests/auth/login.spec.ts` - E2E tests for login flow (after Story 1.7 creates e2e structure)

## Change Log

- 2025-12-11: Story created by create-story workflow. Identified that login flow is ~95% complete with minor UX improvements and tests remaining.
