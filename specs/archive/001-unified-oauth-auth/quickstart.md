# Quickstart: Unified OAuth Authentication

**Feature**: 001-unified-oauth-auth
**Date**: 2025-12-16

## Overview

This guide provides a quick reference for implementing unified OAuth authentication. The feature replaces separate login/signup screens with a single OAuth-only authentication screen.

---

## Key Files to Modify

| File | Action | Purpose |
|------|--------|---------|
| `app/(auth)/index.tsx` | CREATE | New unified auth screen |
| `app/(auth)/login.tsx` | DELETE | Replaced by unified screen |
| `app/(auth)/signup.tsx` | DELETE | Replaced by unified screen |
| `lib/auth/oauth.ts` | MODIFY | Remove flow distinction, add Apple |
| `lib/auth/callback.ts` | MODIFY | Remove flow parameter |
| `components/ui/SocialAuthButton.tsx` | MODIFY | Add Apple provider support |
| `lib/i18n/en.ts` | MODIFY | Add unified auth strings |
| `supabase/config.toml` | MODIFY | Enable Apple OAuth |

---

## Quick Implementation Steps

### 1. Create Unified Auth Screen

```tsx
// app/(auth)/index.tsx
import { useState } from 'react';
import { YStack, H1, Text } from 'tamagui';
import { useTranslation } from 'react-i18next';
import { SocialAuthButton } from '@/components/ui';
import { startOAuthFlow } from '@/lib/auth/oauth';
import { features } from '@/lib/config/features';

export default function AuthScreen() {
  const { t } = useTranslation();
  const [error, setError] = useState('');

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError('');
    const result = await startOAuthFlow({ provider });
    if (!result.success && result.error) {
      setError(t('auth.error.oauthFailed'));
    }
  };

  return (
    <YStack flex={1} padding="$6" justifyContent="center" gap="$4">
      <H1 textAlign="center">{t('auth.unified.title')}</H1>
      <Text textAlign="center" color="$textMuted">
        {t('auth.unified.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={768} alignSelf="center" width="100%">
        <SocialAuthButton
          provider="google"
          onPress={() => handleOAuth('google')}
          testID="google-auth-button"
        />

        {features.appleAuth && (
          <SocialAuthButton
            provider="apple"
            onPress={() => handleOAuth('apple')}
            testID="apple-auth-button"
          />
        )}

        {error && (
          <Text color="$red10" textAlign="center" data-testid="error-message">
            {error}
          </Text>
        )}
      </YStack>
    </YStack>
  );
}
```

### 2. Update OAuth Flow (Remove Flow Distinction)

```typescript
// lib/auth/oauth.ts - Key changes
export type OAuthProvider = 'google' | 'apple';

// Remove OAuthFlow type and flow parameter
interface OAuthOptions {
  provider: OAuthProvider;
}

// Simplified redirect URL (no flow parameter)
const buildRedirectUrl = (): string => {
  const callbackPath = 'auth/callback';
  if (Platform.OS === 'web') {
    return `${window.location.origin}/${callbackPath}`;
  }
  return `${Linking.createURL('/')}${callbackPath}`;
};

export const startOAuthFlow = async ({ provider }: OAuthOptions) => {
  // ... same implementation, remove flow from redirectTo
};
```

### 3. Add Feature Flag

```typescript
// lib/config/features.ts (NEW FILE)
export const features = {
  appleAuth: process.env.EXPO_PUBLIC_APPLE_AUTH_ENABLED === 'true',
};
```

### 4. Update SocialAuthButton for Apple

```typescript
// components/ui/SocialAuthButton.tsx - Add Apple support
const label = (() => {
  switch (provider) {
    case 'google':
      return t('auth.continueWithGoogle');
    case 'apple':
      return t('auth.continueWithApple');
    default:
      return t('auth.continueWith', { provider });
  }
})();
```

### 5. Add i18n Strings

```typescript
// lib/i18n/en.ts - Add to auth section
auth: {
  unified: {
    title: 'Welcome to eql',
    subtitle: 'Sign in to continue your learning journey',
  },
  continueWithGoogle: 'Continue with Google',
  continueWithApple: 'Continue with Apple',
  // ... keep existing error strings
}
```

### 6. Enable Apple OAuth in Supabase

```toml
# supabase/config.toml
[auth.external.apple]
enabled = true  # Change from false
client_id = "env(APPLE_CLIENT_ID)"
secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"
```

---

## Testing

### E2E Test Update

```typescript
// e2e/tests/auth-unified.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Unified Auth Screen', () => {
  test('shows Google auth button', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('google-auth-button')).toBeVisible();
  });

  test('shows Apple button when enabled', async ({ page }) => {
    // Only if EXPO_PUBLIC_APPLE_AUTH_ENABLED=true
    await page.goto('/');
    const appleButton = page.getByTestId('apple-auth-button');
    // Assert based on feature flag
  });

  test('no separate login/signup links', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Sign Up')).not.toBeVisible();
    await expect(page.getByText('Log In')).not.toBeVisible();
  });
});
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_APPLE_AUTH_ENABLED` | No | Set to 'true' to show Apple button |
| `APPLE_CLIENT_ID` | For Apple | Apple Services ID |
| `SUPABASE_AUTH_EXTERNAL_APPLE_SECRET` | For Apple | Apple private key |

---

## Checklist

- [ ] Create `app/(auth)/index.tsx` with unified screen
- [ ] Delete `app/(auth)/login.tsx`
- [ ] Delete `app/(auth)/signup.tsx`
- [ ] Update `lib/auth/oauth.ts` to remove flow distinction
- [ ] Create `lib/config/features.ts` with feature flags
- [ ] Update `components/ui/SocialAuthButton.tsx` for Apple
- [ ] Update `lib/i18n/en.ts` with new strings
- [ ] Update `supabase/config.toml` for Apple OAuth
- [ ] Update E2E tests for unified flow
- [ ] Verify Google OAuth still works
- [ ] Test Apple OAuth (when credentials available)

---

## Apple Developer Setup (Required for Apple OAuth)

To enable Apple Sign-In, you need an Apple Developer Program membership and must complete the following steps:

### Prerequisites

- Apple Developer Program membership ($99/year)
- Access to Apple Developer Console (https://developer.apple.com)

### Step 1: Create App ID

1. Go to **Certificates, Identifiers & Profiles** > **Identifiers**
2. Click **+** to create a new identifier
3. Select **App IDs** and click **Continue**
4. Select **App** type and click **Continue**
5. Enter:
   - **Description**: eql (or your app name)
   - **Bundle ID**: com.yourcompany.eql (match your app's bundle ID)
6. Under **Capabilities**, enable **Sign in with Apple**
7. Click **Continue** and **Register**

### Step 2: Create Services ID (for Web)

1. Go to **Certificates, Identifiers & Profiles** > **Identifiers**
2. Click **+** to create a new identifier
3. Select **Services IDs** and click **Continue**
4. Enter:
   - **Description**: eql Web Auth
   - **Identifier**: com.yourcompany.eql.web (this is your `APPLE_CLIENT_ID`)
5. Click **Continue** and **Register**
6. Click on the newly created Services ID
7. Enable **Sign in with Apple** checkbox
8. Click **Configure** next to Sign in with Apple
9. Select your App ID as the **Primary App ID**
10. Add **Domains and Subdomains**:
    - Development: `localhost`, `127.0.0.1`
    - Production: `yourdomain.com`
11. Add **Return URLs**:
    - Local: `http://localhost:54321/auth/v1/callback`
    - Production: `https://your-supabase-url.supabase.co/auth/v1/callback`
12. Click **Save** and **Continue**

### Step 3: Generate Private Key

1. Go to **Certificates, Identifiers & Profiles** > **Keys**
2. Click **+** to create a new key
3. Enter a **Key Name** (e.g., "eql Sign in with Apple")
4. Enable **Sign in with Apple** checkbox
5. Click **Configure** and select your App ID
6. Click **Continue** and **Register**
7. **Download the key** (you can only download it once!)
8. Note down the **Key ID** displayed

### Step 4: Configure Supabase

#### For Local Development

Add to your `.env.local`:

```bash
# Apple OAuth Configuration
APPLE_CLIENT_ID=com.yourcompany.eql.web  # Your Services ID
SUPABASE_AUTH_EXTERNAL_APPLE_SECRET="-----BEGIN PRIVATE KEY-----
YOUR_PRIVATE_KEY_CONTENTS_HERE
-----END PRIVATE KEY-----"
```

#### For Production (Supabase Dashboard)

1. Go to **Authentication** > **Providers** > **Apple**
2. Enable Apple provider
3. Enter:
   - **Client ID**: Your Services ID (e.g., `com.yourcompany.eql.web`)
   - **Secret Key**: The contents of your `.p8` private key file
4. Save changes

### Step 5: Enable Feature Flag

To show the Apple button in the UI:

```bash
# In .env.local
EXPO_PUBLIC_APPLE_AUTH_ENABLED=true
```

### Troubleshooting

| Issue | Solution |
|-------|----------|
| "Invalid client_id" | Verify Services ID matches `APPLE_CLIENT_ID` |
| "Invalid redirect_uri" | Check Return URLs in Services ID configuration |
| "Invalid grant" | Verify private key is correct and not expired |
| Button not showing | Check `EXPO_PUBLIC_APPLE_AUTH_ENABLED=true` |

### Testing Apple Sign-In

1. Apple Sign-In requires HTTPS in production
2. For local testing, use the Supabase local development server
3. Test users should use real Apple IDs (no sandbox for Sign in with Apple)

---

## Related Documentation

- [Spec](./spec.md) - Feature specification
- [Research](./research.md) - Technical research
- [Data Model](./data-model.md) - Database schema
- [API Contract](./contracts/auth-flow.openapi.yaml) - API specification
- [Supabase OAuth Docs](https://supabase.com/docs/guides/auth/social-login)
- [Apple Sign in with Apple Docs](https://developer.apple.com/documentation/sign_in_with_apple)
