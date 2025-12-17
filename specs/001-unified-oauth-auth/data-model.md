# Data Model: Unified OAuth Authentication

**Feature**: 001-unified-oauth-auth
**Date**: 2025-12-16
**Status**: Complete

## Overview

This document defines the data model for unified OAuth authentication. The model leverages Supabase Auth's built-in user and session management, with minimal custom extensions.

---

## Entities

### 1. User (Supabase Auth)

Managed by Supabase Auth. Extended via `users` table in public schema.

| Field | Type | Description | Source |
|-------|------|-------------|--------|
| id | UUID | Primary key, matches auth.users.id | Supabase |
| email | string | User's email (from OAuth provider) | OAuth |
| email_confirmed_at | timestamp | Email confirmation timestamp | Supabase |
| created_at | timestamp | Account creation time | Supabase |
| updated_at | timestamp | Last profile update | Supabase |
| last_sign_in_at | timestamp | Most recent authentication | Supabase |
| raw_user_meta_data | JSONB | OAuth provider data (name, avatar, etc.) | OAuth |
| raw_app_meta_data | JSONB | App-specific metadata | App |

**Identity Linking (auth.identities table)**:
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Identity record ID |
| user_id | UUID | FK to auth.users |
| provider | string | 'google', 'apple', 'email' |
| provider_id | string | User ID from OAuth provider |
| identity_data | JSONB | Provider-specific user data |
| created_at | timestamp | When identity was linked |

### 2. Public User Profile (public.users)

Custom table extending Supabase Auth users.

| Field | Type | Nullable | Description |
|-------|------|----------|-------------|
| id | UUID | No | PK, FK to auth.users.id |
| display_name | string | Yes | Display name (from OAuth or user-set) |
| avatar_url | string | Yes | Profile picture URL (from OAuth) |
| auth_provider | string | No | Primary OAuth provider used ('google', 'apple') |
| created_at | timestamptz | No | Account creation timestamp |
| updated_at | timestamptz | No | Last profile update |

**Constraints**:
- `id` references `auth.users(id)` ON DELETE CASCADE
- `auth_provider` IN ('google', 'apple', 'email')

### 3. Session (Supabase Auth)

Fully managed by Supabase Auth. No custom table needed.

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Session ID |
| user_id | UUID | FK to auth.users |
| created_at | timestamp | Session creation time |
| updated_at | timestamp | Last activity |
| factor_id | UUID | MFA factor (if enabled) |
| aal | string | Authenticator Assurance Level |
| not_after | timestamp | Session expiration (30 days from creation) |

**Session Configuration** (in supabase/config.toml):
```toml
[auth]
jwt_expiry = 3600  # 1 hour token expiry
enable_refresh_token_rotation = true
refresh_token_reuse_interval = 10
```

---

## State Transitions

### User Lifecycle

```
[Not Exists] → (OAuth Sign-In) → [Active]
                                    ↓
                               (30 days inactive)
                                    ↓
                              [Session Expired]
                                    ↓
                            (Re-authenticate)
                                    ↓
                                [Active]
```

### Session Lifecycle

```
[None] → (OAuth Success) → [Active Session]
                               ↓
                          (Token Expires - 1hr)
                               ↓
                          [Refresh Required]
                               ↓
                          (Auto-refresh)
                               ↓
                          [Active Session]

                          OR

                          (30 days since creation)
                               ↓
                          [Expired - Re-auth Required]
```

---

## Validation Rules

### Email Validation
- Must be valid email format
- For Apple "Hide My Email": Accept `*@privaterelay.appleid.com` as valid
- Email uniqueness enforced by Supabase Auth (per identity provider)

### Identity Linking Rules
1. Same email across providers → Automatically linked
2. Apple relay email → Never linked (unique identity)
3. Multiple identities per user allowed (Google + Apple with same real email)

### Session Validation
- JWT validated on each request
- Refresh token rotation prevents replay attacks
- Session bound to user's IP/device fingerprint (optional, not enabled)

---

## Indexes

Managed by Supabase Auth. Custom indexes for public.users:

```sql
-- Primary key (automatic)
CREATE INDEX idx_users_auth_provider ON public.users(auth_provider);

-- For finding users by email (via join to auth.users)
-- No custom index needed, use auth.users.email
```

---

## Row Level Security (RLS)

### public.users

```sql
-- Users can read their own profile
CREATE POLICY "Users can view own profile"
ON public.users FOR SELECT
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON public.users FOR UPDATE
USING (auth.uid() = id);

-- Profile created automatically via trigger (no direct INSERT needed)
-- Admin can insert via service role
```

---

## Triggers

### Auto-create public.users on signup

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, display_name, avatar_url, auth_provider, created_at, updated_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    COALESCE(NEW.raw_app_meta_data->>'provider', 'email'),
    NOW(),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## Migration Notes

### Existing Users
- No migration needed for existing OAuth users
- `auth_provider` column added to track primary provider
- Existing users without `auth_provider` default to their first identity's provider

### New Column Addition
```sql
-- Add auth_provider if not exists
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'email';

-- Update existing users based on identities
UPDATE public.users u
SET auth_provider = (
  SELECT provider
  FROM auth.identities i
  WHERE i.user_id = u.id
  ORDER BY created_at ASC
  LIMIT 1
)
WHERE auth_provider = 'email' OR auth_provider IS NULL;
```

---

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      auth.users                              │
│  (Managed by Supabase)                                       │
├─────────────────────────────────────────────────────────────┤
│  id (PK)                                                     │
│  email                                                       │
│  encrypted_password (null for OAuth-only)                    │
│  raw_user_meta_data                                          │
│  created_at, updated_at, last_sign_in_at                    │
└─────────────────────────────────────────────────────────────┘
         │                              │
         │ 1:N                          │ 1:1
         ▼                              ▼
┌─────────────────────┐      ┌─────────────────────────────────┐
│  auth.identities    │      │       public.users              │
├─────────────────────┤      │  (Custom extension)             │
│  id (PK)            │      ├─────────────────────────────────┤
│  user_id (FK)       │      │  id (PK, FK → auth.users)       │
│  provider           │      │  display_name                   │
│  provider_id        │      │  avatar_url                     │
│  identity_data      │      │  auth_provider                  │
│  created_at         │      │  created_at, updated_at         │
└─────────────────────┘      └─────────────────────────────────┘
         │
         │ Examples:
         │ ┌────────────────────────────────────────┐
         │ │ provider: 'google'                     │
         │ │ provider_id: '123456789'               │
         │ │ identity_data: {email, name, picture}  │
         │ └────────────────────────────────────────┘
         │ ┌────────────────────────────────────────┐
         │ │ provider: 'apple'                      │
         │ │ provider_id: 'abc.def.ghi'             │
         │ │ identity_data: {email, name}           │
         │ └────────────────────────────────────────┘
```
