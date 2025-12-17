# Research: Unified OAuth Authentication

**Feature**: 001-unified-oauth-auth
**Date**: 2025-12-16
**Status**: Complete

## Research Summary

This document consolidates research findings for implementing unified OAuth authentication. All technical unknowns have been resolved.

---

## 1. Supabase OAuth Best Practices

### Decision
Use `supabase.auth.signInWithOAuth()` for both Google and Apple providers, with no distinction between login and signup flows.

### Rationale
- Supabase handles user creation automatically on first OAuth sign-in
- The `signInWithOAuth` method works identically for new and returning users
- No need to track "flow" type (login vs signup) - provider handles identity
- Session persistence is handled by Supabase client automatically

### Alternatives Considered
- **Separate signUp/signIn methods**: Rejected - OAuth doesn't distinguish between these
- **Custom user creation flow**: Rejected - Supabase auto-creates users on first OAuth

### Implementation Notes
```typescript
// Simplified flow - no login/signup distinction
const result = await supabase.auth.signInWithOAuth({
  provider: 'google', // or 'apple'
  options: {
    redirectTo: buildRedirectUrl(),
    skipBrowserRedirect: Platform.OS !== 'web',
  },
});
```

---

## 2. Apple Sign-In Implementation

### Decision
Enable Apple OAuth via Supabase with feature flag control. Treat Apple "Hide My Email" relay addresses as unique identities.

### Rationale
- Apple Sign-In is required for App Store apps that offer social login
- Supabase has built-in Apple OAuth support
- Feature flag allows shipping without Apple until Apple Developer setup is complete
- Relay emails (`*@privaterelay.appleid.com`) cannot be reliably linked to real emails

### Alternatives Considered
- **expo-apple-authentication**: Rejected - adds native complexity, Supabase handles OAuth
- **Require real email from Apple**: Rejected - defeats purpose of privacy feature

### Prerequisites for Apple OAuth
1. Apple Developer Program membership
2. App ID with "Sign in with Apple" capability
3. Services ID configured with return URL
4. Private key generated and added to Supabase

### Supabase Configuration
```toml
# supabase/config.toml
[auth.external.apple]
enabled = true  # Set via feature flag/environment
client_id = "env(APPLE_CLIENT_ID)"
secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"
```

---

## 3. Feature Flag Pattern for Apple OAuth

### Decision
Use environment variable `EXPO_PUBLIC_APPLE_AUTH_ENABLED` to control Apple button visibility.

### Rationale
- Expo public env vars are available at build time
- Can deploy with Apple disabled until setup complete
- No runtime config service needed
- Can enable per-environment (dev, staging, prod)

### Implementation
```typescript
// lib/config/features.ts
export const features = {
  appleAuth: process.env.EXPO_PUBLIC_APPLE_AUTH_ENABLED === 'true',
};

// In component
{features.appleAuth && (
  <SocialAuthButton provider="apple" onPress={handleApple} />
)}
```

---

## 4. Expo Router Auth Flow

### Decision
Use Expo Router's file-based routing with `(auth)` group and redirect guards.

### Rationale
- Existing pattern in codebase works well
- File-based routing is cleaner than config-based
- Route groups `(auth)` handle layout without affecting URLs

### Route Structure
```
app/
├── (auth)/
│   ├── _layout.tsx     # Auth layout (no tabs, centered content)
│   ├── index.tsx       # NEW: Unified auth screen (default route)
│   ├── onboarding.tsx  # Post-signup onboarding
│   └── auth/
│       └── callback.tsx # OAuth callback handler
├── (tabs)/
│   └── ...             # Authenticated app routes
└── _layout.tsx         # Root layout with auth guard
```

---

## 5. Session Persistence Strategy

### Decision
Keep existing Supabase session persistence (30-day expiry) with no changes.

### Rationale
- Supabase client already handles session storage
- Uses AsyncStorage on native, localStorage on web
- Session refresh happens automatically
- No migration needed - session format unchanged

### Verification
```typescript
// Session restoration happens automatically in _layout.tsx
supabase.auth.onAuthStateChange((event, session) => {
  if (session) {
    // User is authenticated
  } else {
    // Redirect to auth screen
  }
});
```

---

## 6. Account Linking Strategy

### Decision
Auto-link OAuth providers when email addresses exactly match. Apple relay emails create separate accounts.

### Rationale
- Reduces duplicate accounts for users with same email across providers
- Respects Apple's privacy feature by not attempting to link relay emails
- Supabase handles linking automatically when emails match

### Edge Cases
| Scenario | Behavior |
|----------|----------|
| Google user signs in with Apple (same email) | Accounts linked, single user |
| Google user signs in with Apple (Hide My Email) | New account created |
| Apple relay user signs in with Google | Cannot link (different emails) |

---

## 7. E2E Testing Strategy

### Decision
Update E2E tests to use unified auth flow. Keep email/password path for test automation.

### Rationale
- E2E tests cannot easily automate real OAuth flows (requires browser interaction)
- Supabase allows email/password auth alongside OAuth
- Test users can use email/password while real users use OAuth

### Test Approach
```typescript
// e2e/tests/auth-unified.spec.ts
test('unified auth screen shows OAuth buttons', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('google-auth-button')).toBeVisible();
  // Apple button visible only if feature flag enabled
});

// For actual login in tests, use email/password
async function loginAsTestUser(page) {
  await page.request.post('/auth/v1/token', {
    data: { email: 'test@example.com', password: 'testpass' }
  });
}
```

---

## 8. i18n Keys for Unified Auth

### Decision
Add new i18n keys for unified auth screen, deprecate separate login/signup keys.

### New Keys
```typescript
// lib/i18n/en.ts
auth: {
  unified: {
    title: 'Welcome to eql',
    subtitle: 'Sign in to continue your learning journey',
  },
  continueWithGoogle: 'Continue with Google',
  continueWithApple: 'Continue with Apple',
  error: {
    oauthFailed: 'Unable to sign in. Please try again.',
    oauthCancelled: 'Sign in was cancelled.',
    providerMismatch: 'Please use the same provider you signed up with.',
  },
}
```

---

## Resolved Technical Unknowns

| Unknown | Resolution |
|---------|------------|
| How to handle login vs signup distinction? | Remove it - OAuth doesn't need distinction |
| How to feature-flag Apple OAuth? | Environment variable `EXPO_PUBLIC_APPLE_AUTH_ENABLED` |
| How to handle Apple Hide My Email? | Treat as unique identity, create separate account |
| How to test OAuth in E2E? | Keep email/password for test automation |
| How to link accounts across providers? | Supabase auto-links when emails match |

---

## Next Steps

1. Proceed to Phase 1: Design & Contracts
2. Generate data-model.md
3. Generate API contracts
4. Generate quickstart.md
