# Story 2.3: Implement Authentication State Management

Status: ready-for-dev
Epic: 2 - User Authentication & Onboarding
Story Key: 2-3-implement-authentication-state-management

---

## Story

As a developer,
I want centralized authentication state management,
So that the app knows whether user is logged in across all screens.

---

## Acceptance Criteria

1. **Given** the app initializes
   **When** I check authentication state
   **Then** Auth store provides current user or null

2. **Given** routes are protected
   **When** user is not authenticated
   **Then** Protected routes redirect to login

3. **Given** user is authenticated
   **When** user navigates to auth routes
   **Then** Auth routes redirect to dashboard

4. **Given** the app launches
   **When** session exists in storage
   **Then** Session restore happens automatically on app launch

5. **Given** user clicks logout
   **When** logout completes
   **Then** Logout clears session and redirects to login

---

## Implementation Status

### FULLY IMPLEMENTED

This story is **100% complete**. All acceptance criteria are satisfied by existing code.

| AC | Component | Status | Location |
|----|-----------|--------|----------|
| #1 Auth state | `useAuthStore` Zustand store | Done | `stores/useAuthStore.ts` |
| #1 Current user | `user`, `session`, `isAuthenticated` | Done | `stores/useAuthStore.ts` |
| #2 Protected routes | `AuthGuard` component | Done | `app/_layout.tsx:13-33` |
| #3 Auth route redirect | `AuthGuard` handles both directions | Done | `app/_layout.tsx:26-28` |
| #4 Session restore | `getSession()` on mount | Done | `app/_layout.tsx:44-48` |
| #4 Auto-refresh | `onAuthStateChange()` listener | Done | `app/_layout.tsx:51-56` |
| #5 Logout | `handleLogout()` function | Done | `app/(tabs)/profile.tsx:15-20` |
| #5 Clear session | `supabase.auth.signOut()` + `clear()` | Done | `app/(tabs)/profile.tsx:16-18` |
| #5 Clear cache | `queryClient.clear()` | Done | `app/(tabs)/profile.tsx:18` |
| #5 Redirect | `router.replace('/(auth)/login')` | Done | `app/(tabs)/profile.tsx:19` |

### Implementation Details

**Auth Store (`stores/useAuthStore.ts`):**
```typescript
interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  clear: () => void;
}
```

**Auth Guard (`app/_layout.tsx`):**
- Checks `isAuthenticated` and `isLoading` from store
- Redirects unauthenticated users to `/(auth)/login`
- Redirects authenticated users away from `/(auth)/*` to `/(tabs)`
- Shows loading state during session check

**Session Restore (`app/_layout.tsx`):**
- Calls `supabase.auth.getSession()` on mount
- Subscribes to `onAuthStateChange()` for real-time updates
- Cleans up subscription on unmount

**Logout (`app/(tabs)/profile.tsx`):**
- Calls `supabase.auth.signOut()`
- Clears auth store via `clear()`
- Clears React Query cache via `queryClient.clear()`
- Redirects to login

---

## Remaining Work

| Task | Priority | Notes |
|------|----------|-------|
| Create `useAuth` hook | Could | Optional convenience wrapper per architecture |
| Add unit tests | Should | Test auth store actions |
| Add E2E tests | Should | Test redirect flows |

---

## Tasks / Subtasks

- [ ] **Task 1: Create useAuth Hook (Optional)** (Architecture suggests this)
  - [ ] 1.1 Create `hooks/useAuth.ts`
  - [ ] 1.2 Export convenience methods: `login`, `logout`, `user`, `isAuthenticated`
  - [ ] 1.3 Wrap `useAuthStore` selectors for cleaner API

- [ ] **Task 2: Add Unit Tests**
  - [ ] 2.1 Create `stores/useAuthStore.test.ts`
  - [ ] 2.2 Test `setSession` updates `isAuthenticated`
  - [ ] 2.3 Test `clear` resets all state

- [ ] **Task 3: Add E2E Tests**
  - [ ] 3.1 Create `e2e/tests/auth/auth-guard.spec.ts`
  - [ ] 3.2 Test unauthenticated user redirected to login
  - [ ] 3.3 Test authenticated user redirected away from auth routes
  - [ ] 3.4 Test logout clears session and redirects

---

## Dev Notes

### Architecture Compliance

**Critical References:**
- [Source: docs/epics.md#Story-2.3] - Original story requirements
- [Source: docs/architecture.md#State-Management] - Zustand store patterns
- [Source: docs/architecture.md#Authentication-Flow] - Auth flow process

**Architecture Note:** The epics file mentions using "React Context API" for auth, but the architecture document specifies Zustand. The implementation correctly uses Zustand per the architecture document, which takes precedence.

### Technical Implementation

**Why Zustand over Context?**
Per `docs/architecture.md`:
> State Management Decision: Zustand - Simple, unopinionated, and works outside React components (great for auth tokens and async logic).

The current implementation correctly follows this pattern.

**Auth Flow (Already Implemented):**
1. App loads → `_layout.tsx` calls `getSession()`
2. If session exists → `setSession(session)`, `setLoading(false)`
3. `AuthGuard` checks `isAuthenticated`
4. Redirects based on current route and auth state
5. `onAuthStateChange` keeps state in sync

### Optional useAuth Hook

If you want a convenience wrapper (per architecture suggestion):

```typescript
// hooks/useAuth.ts
import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { supabase } from '@/lib/supabase';
import { queryClient } from '@/lib/queryClient';

export function useAuth() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const clear = useAuthStore((s) => s.clear);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    clear();
    queryClient.clear();
    router.replace('/(auth)/login');
  }, [clear, router]);

  return {
    session,
    user,
    isAuthenticated,
    isLoading,
    logout,
  };
}
```

**Usage:**
```typescript
const { user, isAuthenticated, logout } = useAuth();
```

This is optional since `useAuthStore` already provides all functionality.

### E2E Test Templates

```typescript
// e2e/tests/auth/auth-guard.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Auth Guard', () => {
  test('unauthenticated user is redirected to login', async ({ page }) => {
    // Clear any existing session
    await page.context().clearCookies();

    await page.goto('/(tabs)');

    // Should redirect to login
    await expect(page).toHaveURL(/.*login/);
  });

  test('authenticated user is redirected from auth routes', async ({ page }) => {
    // Login first (use storage state from auth.setup.ts)
    // ... login logic ...

    await page.goto('/(auth)/login');

    // Should redirect to tabs
    await expect(page).toHaveURL(/.*tabs/);
  });

  test('logout clears session and redirects', async ({ page }) => {
    // Login first
    // ... login logic ...

    await page.goto('/(tabs)/profile');
    await page.click('[data-testid="logout-button"]');

    // Should redirect to login
    await expect(page).toHaveURL(/.*login/);

    // Refresh should stay on login (session cleared)
    await page.reload();
    await expect(page).toHaveURL(/.*login/);
  });
});
```

---

## Dev Agent Record

### Context Reference

Story context created via `create-story` workflow analyzing:
- `docs/epics.md` (Story 2.3 requirements)
- `docs/architecture.md` (State management and auth patterns)
- `stores/useAuthStore.ts` (Existing auth store - complete)
- `app/_layout.tsx` (Auth guard and session sync - complete)
- `app/(tabs)/profile.tsx` (Logout implementation - complete)
- `app/index.tsx` (Entry redirect logic - complete)

### Agent Model Used

Claude Opus 4.5

### Completion Notes List

_To be populated during implementation_

---

## File List

**Files Already Complete:**
- `stores/useAuthStore.ts` - Auth state management
- `app/_layout.tsx` - Auth guard, session restore, onAuthStateChange
- `app/(tabs)/profile.tsx` - Logout functionality
- `app/index.tsx` - Entry point redirect

**Files to Create (Optional):**
- `hooks/useAuth.ts` - Convenience hook (optional per architecture)
- `stores/useAuthStore.test.ts` - Unit tests
- `e2e/tests/auth/auth-guard.spec.ts` - E2E tests

## Change Log

- 2025-12-11: Story created by create-story workflow. Identified that story is 100% implemented - all acceptance criteria satisfied. Only optional enhancements (useAuth hook) and tests remain.
