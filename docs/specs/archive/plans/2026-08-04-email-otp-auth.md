# Email OTP Authentication — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make email one-time-code the primary way into the app, with split login (existing users only) and register (creates accounts) flows, protected by Cloudflare Turnstile.

**Architecture:** Two entry screens (`index.tsx` login, `register.tsx`) both funnel into a shared `verify.tsx` code screen. Auth calls live in `src/lib/auth/emailOtp.ts`; the resend cooldown ladder is a pure policy module with a thin AsyncStorage wrapper. Turnstile is a universal component with a web implementation and a native stub that throws. The provider-mismatch guard is deleted in favour of Supabase identity linking.

**Tech Stack:** Expo Router, Tamagui, `@supabase/supabase-js` v2, AsyncStorage, Playwright, Jest, Supabase CLI (schema-first).

**Design doc:** [`2026-08-04-email-otp-auth-design.md`](./2026-08-04-email-otp-auth-design.md)

## Global Constraints

- **Constitution I:** every user-facing flow needs a Playwright spec in `e2e/tests/`.
- **Constitution V:** loading states use `<Spinner />` / `<LoadingSkeleton />` / `<EmptyState />` only.
- **Constitution VII:** `supabase/schemas/*.sql` is authoritative; migrations are generated via `supabase db diff`. Never hand-edit a migration except for non-diffable entities.
- **Cross-platform parity:** no `.css`, no `className`, no raw `div`/`span` for app UI. Tamagui + RN style props only. The single approved exception is `TurnstileWidget.tsx`, which mounts a third-party script into a `YStack` ref — flagged and approved in the design doc.
- **Test IDs:** every interactive element gets both `testID` and `data-testid`. Inputs `{name}-input`, buttons `{action}-button`, containers `{component}-container`.
- **TypeScript strict:** no `any`.
- **Unit tests:** business logic and utilities only. Do NOT unit-test React components.
- **i18n:** all user-visible copy goes through `t()` with keys in `src/lib/i18n/en.ts`. No literal strings in JSX.
- **Local tooling:** Supabase CLI is `pnpm exec supabase` (not on PATH). Docker needs `PATH=/Applications/Docker.app/Contents/Resources/bin:$PATH` and `DOCKER_HOST=unix://$HOME/.docker/run/docker.sock`.
- **E2E runs a prebuilt bundle:** `pnpm build:web` before `pnpm test` after any app-code change. Spec-file-only edits need no rebuild.
- **Turnstile keys:** local + CI use the always-passing test pair (sitekey `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`). Production uses real keys.

---

### Task 1: Profile columns + trigger sanitization

Adds `gender` and `birth_year` to `public.users` and teaches `handle_new_user()` to read them out of client-supplied signup metadata without trusting it.

**Files:**
- Modify: `supabase/schemas/tables.sql:10-24`
- Modify: `supabase/schemas/functions.sql:44-78`
- Create: `supabase/migrations/<timestamp>_email_otp_profile_fields.sql` (generated)
- Modify: `src/types/database.ts` (generated)

**Interfaces:**
- Consumes: nothing.
- Produces: `public.users.gender TEXT` (one of `female` | `male` | `non_binary` | `prefer_not_to_say`, nullable), `public.users.birth_year SMALLINT` (nullable, 1900–2100). `handle_new_user()` reads `raw_user_meta_data` keys `display_name`, `gender`, `birth_year`.

- [ ] **Step 1: Add the columns to the authoritative schema**

In `supabase/schemas/tables.sql`, inside `CREATE TABLE public.users`, after the `auth_provider TEXT,` line:

```sql
    auth_provider TEXT,
    gender TEXT CHECK (gender IN ('female', 'male', 'non_binary', 'prefer_not_to_say')),
    birth_year SMALLINT CHECK (birth_year BETWEEN 1900 AND 2100),
    can_report BOOLEAN NOT NULL DEFAULT true
```

Both nullable on purpose: Google signups never supply them, and the register form lets users skip them.

- [ ] **Step 2: Sanitize the metadata in the trigger**

Replace the whole `handle_new_user()` function in `supabase/schemas/functions.sql` with:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
  v_gender TEXT;
  v_birth_year SMALLINT;
BEGIN
  -- Extract provider from auth.users metadata.
  -- For OAuth users, Supabase populates raw_app_meta_data with `provider` and/or `providers`.
  v_provider := COALESCE(
    NULLIF(NEW.raw_app_meta_data->>'provider', ''),
    NULLIF(NEW.raw_app_meta_data->'providers'->>0, ''),
    'unknown'
  );

  -- raw_user_meta_data is CLIENT-SUPPLIED and unvalidated (signInWithOtp options.data).
  -- Whitelist rather than trust: an unknown gender becomes NULL rather than violating
  -- the CHECK constraint, which would abort the INSERT and leave the account unusable.
  v_gender := NULLIF(NEW.raw_user_meta_data->>'gender', '');
  IF v_gender IS NOT NULL
     AND v_gender NOT IN ('female', 'male', 'non_binary', 'prefer_not_to_say') THEN
    v_gender := NULL;
  END IF;

  -- Safe cast: a raw ::smallint on attacker-controlled text throws, and a throw inside
  -- this trigger aborts signup entirely. Out-of-range values become NULL.
  BEGIN
    v_birth_year := NULLIF(NEW.raw_user_meta_data->>'birth_year', '')::SMALLINT;
    IF v_birth_year IS NOT NULL AND (v_birth_year < 1900 OR v_birth_year > 2100) THEN
      v_birth_year := NULL;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_birth_year := NULL;
  END;

  -- Insert user profile with auth_provider and last_login_at.
  -- ON CONFLICT DO NOTHING keeps signup from ever failing if a profile row already
  -- exists (e.g. seeded users, or a re-fired trigger), which would otherwise abort
  -- auth user creation and leave the account unusable.
  INSERT INTO public.users (
    id, email, display_name, auth_provider, last_login_at, gender, birth_year
  )
  VALUES (
    NEW.id,
    NEW.email,
    LEFT(NULLIF(NEW.raw_user_meta_data->>'display_name', ''), 80),
    v_provider,
    NOW(),
    v_gender,
    v_birth_year
  )
  ON CONFLICT (id) DO NOTHING;

  -- Initialize user streaks
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';
```

Leave the `REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated;` line directly below it untouched — `db diff` drops function grants (see the migration review checklist).

- [ ] **Step 3: Generate the migration**

```bash
export PATH=/Applications/Docker.app/Contents/Resources/bin:$PATH
export DOCKER_HOST=unix://$HOME/.docker/run/docker.sock
pnpm exec supabase stop
pnpm exec supabase db diff -f email_otp_profile_fields
```

- [ ] **Step 4: Review the generated migration**

Open `supabase/migrations/<timestamp>_email_otp_profile_fields.sql` and check against the project checklist:
- Both `ADD COLUMN` statements present, with their CHECK constraints.
- `handle_new_user()` body present and **not truncated** — the `EXCEPTION WHEN OTHERS` block is the part most likely to be mangled.
- No unexpected `DROP` statements.
- **Hand-add the revoke if missing** — `db diff` omits function grants:

```sql
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
```

- [ ] **Step 5: Apply and regenerate types**

```bash
pnpm exec supabase start
pnpm exec supabase db reset
pnpm db:types
```

- [ ] **Step 6: Verify the trigger sanitizes**

This is the real test of the task. Run against the local DB:

```bash
pnpm exec supabase db reset >/dev/null 2>&1
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" <<'SQL'
-- good values survive
INSERT INTO auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'good@test.com', '{"display_name":"Ada","gender":"female","birth_year":"1990"}', '{"provider":"email"}');

-- junk is nulled, not rejected
INSERT INTO auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'junk@test.com', '{"display_name":"Bob","gender":"wizard","birth_year":"not-a-year"}', '{"provider":"email"}');

SELECT email, display_name, gender, birth_year FROM public.users
WHERE email IN ('good@test.com','junk@test.com') ORDER BY email;
SQL
```

Expected: `good@test.com | Ada | female | 1990` and `junk@test.com | Bob | <null> | <null>`. The junk insert must **succeed** — if it errors, the sanitization is wrong and real signups would break.

- [ ] **Step 7: Commit**

```bash
git add supabase/schemas supabase/migrations src/types/database.ts
git commit -m "feat(db): add gender + birth_year to users, sanitize signup metadata"
```

---

### Task 2: Supabase auth config + OTP email template

Tightens GoTrue's rate limits and adds the email template that actually contains the code. **Captcha is deliberately NOT enabled here** — that lands in Task 11 together with the E2E repairs it forces.

**Files:**
- Modify: `supabase/config.toml`
- Create: `supabase/templates/magic_link.html`

**Interfaces:**
- Consumes: nothing.
- Produces: a 6-digit code delivered by email, valid 10 minutes; per-address send floor of 60s.

- [ ] **Step 1: Create the email template**

The stock Supabase Magic Link template contains only a confirmation URL. Without `{{ .Token }}` the email arrives with **no code in it** and the whole feature is silently broken.

Create `supabase/templates/magic_link.html`:

```html
<h2>Your eql login code</h2>

<p>Enter this code to sign in:</p>

<p style="font-size: 32px; font-weight: bold; letter-spacing: 6px; margin: 24px 0;">{{ .Token }}</p>

<p>This code expires in 10 minutes. If you didn't request it, you can ignore this email.</p>
```

- [ ] **Step 2: Tighten the auth config**

In `supabase/config.toml`, under `[auth.email]`, change `max_frequency` and `otp_expiry` (leave `otp_length = 6`):

```toml
# Controls the minimum amount of time that must pass before sending another signup confirmation or password reset email.
max_frequency = "60s"
# Number of characters used in the email OTP.
otp_length = 6
# Number of seconds before the email OTP expires.
otp_expiry = 600
```

Under `[auth.rate_limit]`, change three values:

```toml
# Number of emails that can be sent per hour. Requires auth.email.smtp to be enabled.
# Project-wide: deliberately generous. Too low and an attacker burns the quota and
# locks out every legitimate login.
email_sent = 30
# Number of sign up and sign-in requests in a 5 minute interval per IP address.
# Per-IP across ALL methods including Google, so a shared office NAT shares this budget.
sign_in_sign_ups = 10
# Number of OTP / Magic link verifications in a 5 minute interval per IP address.
token_verifications = 10
```

- [ ] **Step 3: Register the template**

Also in `supabase/config.toml`, directly below the `[auth.email]` block's `otp_expiry` line (before the commented `[auth.email.smtp]` section), add:

```toml
[auth.email.template.magic_link]
subject = "Your eql login code"
content_path = "./templates/magic_link.html"
```

- [ ] **Step 4: Restart and verify the code lands in the email**

```bash
export PATH=/Applications/Docker.app/Contents/Resources/bin:$PATH
export DOCKER_HOST=unix://$HOME/.docker/run/docker.sock
pnpm exec supabase stop && pnpm exec supabase start
```

Then send yourself a code and read it out of Mailpit:

```bash
curl -s -X POST "http://127.0.0.1:54321/auth/v1/otp" \
  -H "apikey: $(pnpm exec supabase status -o json | python3 -c 'import json,sys;print(json.load(sys.stdin)["ANON_KEY"])')" \
  -H "Content-Type: application/json" \
  -d '{"email":"tmpl@test.com","create_user":true}'
curl -s "http://127.0.0.1:54324/api/v1/mailbox/tmpl" | python3 -m json.tool
```

Expected: a message exists. Fetch its body and confirm a 6-digit number is present:

```bash
curl -s "http://127.0.0.1:54324/api/v1/mailbox/tmpl" \
  | python3 -c 'import json,sys;print(json.load(sys.stdin)[-1]["id"])' \
  | xargs -I{} curl -s "http://127.0.0.1:54324/api/v1/mailbox/tmpl/{}" \
  | python3 -c 'import json,sys,re;b=json.load(sys.stdin)["body"];print(re.findall(r"\b\d{6}\b", b.get("html","")+b.get("text","")))'
```

Expected: a list containing one 6-digit string. An empty list means the template is not wired up — fix before moving on.

- [ ] **Step 5: Document the production prerequisites**

Append to `supabase/config.toml` directly under the commented `[auth.email.smtp]` block:

```toml
# PRODUCTION PREREQUISITE (Resend):
#   1. Verify a sending domain in Resend, take the SMTP credentials.
#   2. Set them in the remote Supabase dashboard (Auth > SMTP Settings), AND uncomment
#      the block above with env() substitution for local parity.
#   3. Supabase's built-in email service is TEST-ONLY (~2/hour, unreliable delivery to
#      arbitrary addresses) and CANNOT carry a primary login method.
#   4. config.toml drives LOCAL ONLY — mirror the rate_limit and captcha settings in
#      the remote dashboard by hand.
```

- [ ] **Step 6: Commit**

```bash
git add supabase/config.toml supabase/templates/magic_link.html
git commit -m "feat(auth): tighten OTP rate limits, add code email template"
```

---

### Task 3: Resend cooldown ladder

Pure policy module plus a thin AsyncStorage wrapper. This is the one piece of genuinely new logic in the feature, so it gets real unit tests.

**Files:**
- Create: `src/lib/auth/otpCooldown.ts`
- Create: `src/lib/auth/otpCooldown.test.ts`
- Modify: `src/lib/storageKeys.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `type CooldownState = { attempts: number; lastSentAt: number }`
  - `evaluateCooldown(state: CooldownState | null, now: number): { allowed: boolean; waitMs: number; hardStopped: boolean }`
  - `recordSend(state: CooldownState | null, now: number): CooldownState`
  - `readCooldown(email: string): Promise<CooldownState | null>`
  - `writeCooldown(email: string, state: CooldownState): Promise<void>`
  - `clearCooldown(email: string): Promise<void>`
  - `otpCooldownKey(email: string): string`

- [ ] **Step 1: Add the storage key builder**

Append to `src/lib/storageKeys.ts`:

```typescript
/**
 * Per-email OTP resend cooldown state.
 * Keyed by lowercased email so a page reload cannot reset the ladder.
 * Used by `lib/auth/otpCooldown.ts`.
 */
export const otpCooldownKey = (email: string): string =>
  `eql-otp-cooldown:${email.trim().toLowerCase()}`;
```

- [ ] **Step 2: Write the failing tests**

Create `src/lib/auth/otpCooldown.test.ts`:

```typescript
import {
  evaluateCooldown,
  recordSend,
  COOLDOWN_LADDER_MS,
  HARD_STOP_MS,
} from './otpCooldown';

const NOW = 1_700_000_000_000;

describe('evaluateCooldown', () => {
  it('allows the first send when there is no prior state', () => {
    expect(evaluateCooldown(null, NOW)).toEqual({
      allowed: true,
      waitMs: 0,
      hardStopped: false,
    });
  });

  it('blocks a second send within 60s and reports the remaining wait', () => {
    const state = { attempts: 1, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 20_000)).toEqual({
      allowed: false,
      waitMs: 40_000,
      hardStopped: false,
    });
  });

  it('allows the second send once 60s has elapsed', () => {
    const state = { attempts: 1, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 60_000).allowed).toBe(true);
  });

  it('requires 5 minutes before the third send', () => {
    const state = { attempts: 2, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 60_000).allowed).toBe(false);
    expect(evaluateCooldown(state, NOW + 300_000).allowed).toBe(true);
  });

  it('requires 15 minutes before the fourth send', () => {
    const state = { attempts: 3, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 300_000).allowed).toBe(false);
    expect(evaluateCooldown(state, NOW + 900_000).allowed).toBe(true);
  });

  it('hard stops after the fourth send for one hour', () => {
    const state = { attempts: 4, lastSentAt: NOW };
    const blocked = evaluateCooldown(state, NOW + 900_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.hardStopped).toBe(true);
  });

  it('resets to a clean slate once the hard stop window passes', () => {
    const state = { attempts: 4, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + HARD_STOP_MS)).toEqual({
      allowed: true,
      waitMs: 0,
      hardStopped: false,
    });
  });

  it('treats stale state from a previous session as a clean slate', () => {
    const state = { attempts: 2, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + HARD_STOP_MS + 1).allowed).toBe(true);
  });

  it('exposes a three-rung ladder', () => {
    expect(COOLDOWN_LADDER_MS).toEqual([60_000, 300_000, 900_000]);
  });
});

describe('recordSend', () => {
  it('starts the ladder at one attempt', () => {
    expect(recordSend(null, NOW)).toEqual({ attempts: 1, lastSentAt: NOW });
  });

  it('increments an existing ladder', () => {
    expect(recordSend({ attempts: 2, lastSentAt: NOW - 1000 }, NOW)).toEqual({
      attempts: 3,
      lastSentAt: NOW,
    });
  });

  it('restarts the ladder when the prior state is stale', () => {
    const stale = { attempts: 3, lastSentAt: NOW - HARD_STOP_MS - 1 };
    expect(recordSend(stale, NOW)).toEqual({ attempts: 1, lastSentAt: NOW });
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `pnpm test:unit src/lib/auth/otpCooldown.test.ts`
Expected: FAIL — `Cannot find module './otpCooldown'`.

- [ ] **Step 4: Implement the module**

Create `src/lib/auth/otpCooldown.ts`:

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
import { otpCooldownKey } from '@/lib/storageKeys';

/**
 * Escalating resend cooldown.
 *
 * This is a UX layer, NOT a security control — a scripted attacker ignores it entirely.
 * It exists to stop accidental hammering and to show the user a countdown instead of an
 * opaque GoTrue error. The real floor is GoTrue's `max_frequency` + Turnstile.
 */

/** Wait required before send N+1, indexed by attempts already made. */
export const COOLDOWN_LADDER_MS = [60_000, 300_000, 900_000] as const;

/** After this many sends, the address is blocked for HARD_STOP_MS. */
export const MAX_ATTEMPTS = COOLDOWN_LADDER_MS.length + 1;

/** Hard-stop duration, and the staleness window after which the ladder resets. */
export const HARD_STOP_MS = 3_600_000;

export interface CooldownState {
  /** Sends already made in the current window. */
  attempts: number;
  /** Epoch ms of the most recent send. */
  lastSentAt: number;
}

export interface CooldownDecision {
  allowed: boolean;
  /** Milliseconds remaining until allowed; 0 when allowed. */
  waitMs: number;
  /** True when the ladder is exhausted rather than merely cooling down. */
  hardStopped: boolean;
}

const ALLOWED: CooldownDecision = { allowed: true, waitMs: 0, hardStopped: false };

const isStale = (state: CooldownState, now: number): boolean =>
  now - state.lastSentAt >= HARD_STOP_MS;

export const evaluateCooldown = (
  state: CooldownState | null,
  now: number
): CooldownDecision => {
  if (!state || state.attempts <= 0 || isStale(state, now)) return ALLOWED;

  if (state.attempts >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      waitMs: state.lastSentAt + HARD_STOP_MS - now,
      hardStopped: true,
    };
  }

  const required = COOLDOWN_LADDER_MS[state.attempts - 1];
  const elapsed = now - state.lastSentAt;
  if (elapsed >= required) return ALLOWED;

  return { allowed: false, waitMs: required - elapsed, hardStopped: false };
};

export const recordSend = (state: CooldownState | null, now: number): CooldownState => {
  if (!state || isStale(state, now)) return { attempts: 1, lastSentAt: now };
  return { attempts: state.attempts + 1, lastSentAt: now };
};

export const readCooldown = async (email: string): Promise<CooldownState | null> => {
  try {
    const raw = await AsyncStorage.getItem(otpCooldownKey(email));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as CooldownState).attempts === 'number' &&
      typeof (parsed as CooldownState).lastSentAt === 'number'
    ) {
      return parsed as CooldownState;
    }
    return null;
  } catch {
    return null;
  }
};

export const writeCooldown = async (email: string, state: CooldownState): Promise<void> => {
  try {
    await AsyncStorage.setItem(otpCooldownKey(email), JSON.stringify(state));
  } catch {
    // Cooldown is best-effort UX; never block a send on storage failure.
  }
};

export const clearCooldown = async (email: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(otpCooldownKey(email));
  } catch {
    // ignore
  }
};
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm test:unit src/lib/auth/otpCooldown.test.ts`
Expected: PASS, 12 tests.

- [ ] **Step 6: Commit**

```bash
git add src/lib/auth/otpCooldown.ts src/lib/auth/otpCooldown.test.ts src/lib/storageKeys.ts
git commit -m "feat(auth): add escalating OTP resend cooldown ladder"
```

---

### Task 4: Email OTP auth calls

Wraps `signInWithOtp` / `verifyOtp` and maps GoTrue's error strings onto a small set of codes the screens can branch on.

**Files:**
- Create: `src/lib/auth/emailOtp.ts`
- Create: `src/lib/auth/emailOtp.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `const GENDER_VALUES = ['female','male','non_binary','prefer_not_to_say']`, `type Gender`
  - `type OtpErrorCode = 'no_account' | 'rate_limited' | 'invalid_code' | 'captcha_failed' | 'unknown'`
  - `type OtpResult = { success: boolean; code?: OtpErrorCode; message?: string }`
  - `classifyOtpError(error: { message?: string; status?: number } | null): OtpErrorCode`
  - `type RegisterProfile = { displayName?: string; gender?: Gender | null; birthYear?: number | null }`
  - `sendLoginCode(args: { email: string; captchaToken?: string }): Promise<OtpResult>`
  - `sendRegisterCode(args: { email: string; profile: RegisterProfile; captchaToken?: string }): Promise<OtpResult>`
  - `verifyCode(args: { email: string; token: string }): Promise<OtpResult>`

- [ ] **Step 1: Write the failing tests**

Only `classifyOtpError` is worth unit-testing — the rest are thin SDK wrappers. Create `src/lib/auth/emailOtp.test.ts`:

```typescript
import { classifyOtpError, GENDER_VALUES } from './emailOtp';

describe('classifyOtpError', () => {
  it('returns unknown for a null error', () => {
    expect(classifyOtpError(null)).toBe('unknown');
  });

  it('detects a disabled signup as a missing account', () => {
    expect(classifyOtpError({ message: 'Signups not allowed for otp' })).toBe('no_account');
  });

  it('detects an explicit 422 otp_disabled as a missing account', () => {
    expect(classifyOtpError({ message: 'otp_disabled', status: 422 })).toBe('no_account');
  });

  it('detects a 429 as rate limiting', () => {
    expect(classifyOtpError({ message: 'whatever', status: 429 })).toBe('rate_limited');
  });

  it("detects GoTrue's security-delay message as rate limiting", () => {
    expect(
      classifyOtpError({ message: 'For security purposes, you can only request this after 51 seconds.' })
    ).toBe('rate_limited');
  });

  it('detects an expired or wrong code', () => {
    expect(classifyOtpError({ message: 'Token has expired or is invalid' })).toBe('invalid_code');
  });

  it('detects a captcha rejection', () => {
    expect(classifyOtpError({ message: 'captcha protection: request disallowed' })).toBe(
      'captcha_failed'
    );
  });

  it('falls back to unknown for unrecognised messages', () => {
    expect(classifyOtpError({ message: 'the database exploded' })).toBe('unknown');
  });

  it('is case insensitive', () => {
    expect(classifyOtpError({ message: 'SIGNUPS NOT ALLOWED FOR OTP' })).toBe('no_account');
  });
});

describe('GENDER_VALUES', () => {
  it('matches the database CHECK constraint', () => {
    expect(GENDER_VALUES).toEqual(['female', 'male', 'non_binary', 'prefer_not_to_say']);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test:unit src/lib/auth/emailOtp.test.ts`
Expected: FAIL — `Cannot find module './emailOtp'`.

- [ ] **Step 3: Implement the module**

Create `src/lib/auth/emailOtp.ts`:

```typescript
import { supabase } from '@/lib/supabase';

/** Must stay in sync with the CHECK constraint on public.users.gender. */
export const GENDER_VALUES = ['female', 'male', 'non_binary', 'prefer_not_to_say'] as const;
export type Gender = (typeof GENDER_VALUES)[number];

export type OtpErrorCode =
  | 'no_account'
  | 'rate_limited'
  | 'invalid_code'
  | 'captcha_failed'
  | 'unknown';

export interface OtpResult {
  success: boolean;
  code?: OtpErrorCode;
  /** Raw GoTrue message, for logging only — never render this to the user. */
  message?: string;
}

export interface RegisterProfile {
  displayName?: string;
  gender?: Gender | null;
  birthYear?: number | null;
}

/**
 * GoTrue reports failures as prose, so matching is string-based and deliberately
 * conservative: anything unrecognised falls through to 'unknown' and the caller
 * shows a generic message rather than guessing.
 */
export const classifyOtpError = (
  error: { message?: string; status?: number } | null
): OtpErrorCode => {
  if (!error) return 'unknown';

  const message = (error.message ?? '').toLowerCase();

  if (message.includes('captcha')) return 'captcha_failed';
  if (message.includes('signups not allowed') || message.includes('otp_disabled')) {
    return 'no_account';
  }
  if (
    error.status === 429 ||
    message.includes('rate limit') ||
    message.includes('for security purposes')
  ) {
    return 'rate_limited';
  }
  if (message.includes('expired') || message.includes('invalid')) return 'invalid_code';

  return 'unknown';
};

const toResult = (error: { message?: string; status?: number } | null): OtpResult => {
  if (!error) return { success: true };
  console.error('Email OTP error:', error.message);
  return { success: false, code: classifyOtpError(error), message: error.message };
};

/**
 * Send a code to an EXISTING account. Never creates a user — an unknown address
 * comes back as `no_account` and no email is sent.
 */
export const sendLoginCode = async ({
  email,
  captchaToken,
}: {
  email: string;
  captchaToken?: string;
}): Promise<OtpResult> => {
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, captchaToken },
    });
    return toResult(error);
  } catch (error) {
    return {
      success: false,
      code: 'unknown',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};

/**
 * Send a code AND create the account.
 *
 * The profile lands in `raw_user_meta_data`, which `handle_new_user()` sanitizes before
 * writing to public.users — nothing here is trusted server-side. Note GoTrue creates the
 * auth.users row when the code is SENT, not when it is verified, so an abandoned
 * registration leaves an unconfirmed row behind.
 */
export const sendRegisterCode = async ({
  email,
  profile,
  captchaToken,
}: {
  email: string;
  profile: RegisterProfile;
  captchaToken?: string;
}): Promise<OtpResult> => {
  try {
    const data: Record<string, string> = {};
    if (profile.displayName?.trim()) data.display_name = profile.displayName.trim();
    if (profile.gender) data.gender = profile.gender;
    if (profile.birthYear) data.birth_year = String(profile.birthYear);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, captchaToken, data },
    });
    return toResult(error);
  } catch (error) {
    return {
      success: false,
      code: 'unknown',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};

/** Exchange the emailed code for a session. */
export const verifyCode = async ({
  email,
  token,
}: {
  email: string;
  token: string;
}): Promise<OtpResult> => {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    if (error) return toResult(error);
    if (!data.session) {
      return { success: false, code: 'unknown', message: 'No session returned from Supabase.' };
    }
    return { success: true };
  } catch (error) {
    return {
      success: false,
      code: 'unknown',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test:unit src/lib/auth/emailOtp.test.ts`
Expected: PASS, 10 tests.

- [ ] **Step 5: Typecheck**

Run: `pnpm tsc`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/auth/emailOtp.ts src/lib/auth/emailOtp.test.ts
git commit -m "feat(auth): add email OTP send/verify wrappers with error classification"
```

---

### Task 5: i18n copy

All strings for the three screens, added up front so the screen tasks never inline a literal.

**Files:**
- Modify: `src/lib/i18n/en.ts:8-37`

**Interfaces:**
- Consumes: nothing.
- Produces: the `auth.otp.*`, `auth.register.*` and `auth.error.*` keys used by Tasks 6–8.

- [ ] **Step 1: Replace the auth block**

In `src/lib/i18n/en.ts`, replace the existing Auth section (from `'auth.unified.title'` through `'auth.callback.returnToLogin'`) with:

```typescript
    // Auth - Unified Entry Screen (email OTP primary, Google alongside)
    'auth.unified.title': 'Welcome to eql',
    'auth.unified.subtitle': 'Sign in to continue your learning journey',
    'auth.unified.dividerOr': 'or',
    'auth.unified.noAccountPrompt': 'New here?',
    'auth.unified.createAccount': 'Create an account',

    // Auth - Email OTP
    'auth.otp.email.label': 'Email',
    'auth.otp.email.placeholder': 'you@example.com',
    'auth.otp.send': 'Send code',
    'auth.otp.sending': 'Sending code...',
    'auth.otp.verify.title': 'Check your email',
    'auth.otp.verify.subtitle': 'We sent a 6-digit code to {{email}}.',
    'auth.otp.code.label': 'Code',
    'auth.otp.code.placeholder': '123456',
    'auth.otp.submit': 'Continue',
    'auth.otp.verifying': 'Verifying...',
    'auth.otp.resend': 'Resend code',
    'auth.otp.resendIn': 'Resend in {{seconds}}s',
    'auth.otp.changeEmail': 'Use a different email',
    'auth.otp.error.missingEmail': 'Enter your email address.',
    'auth.otp.error.invalidEmail': 'Enter a valid email address.',
    'auth.otp.error.missingCode': 'Enter the 6-digit code.',
    'auth.otp.error.invalidCode': 'That code is wrong or has expired. Request a new one.',
    'auth.otp.error.noAccount': 'No account with that email.',
    'auth.otp.error.rateLimited': 'Too many attempts. Wait a moment and try again.',
    'auth.otp.error.hardStopped': 'Too many attempts for this email. Try again in an hour.',
    'auth.otp.error.captcha': 'Verification failed. Reload the page and try again.',
    'auth.otp.error.generic': 'Something went wrong. Please try again.',

    // Auth - Register
    'auth.register.title': 'Create your account',
    'auth.register.subtitle': "We'll email you a code to confirm. Only your email is required.",
    'auth.register.name.label': 'Name',
    'auth.register.name.placeholder': 'What should we call you?',
    'auth.register.gender.label': 'Gender',
    'auth.register.gender.female': 'Female',
    'auth.register.gender.male': 'Male',
    'auth.register.gender.non_binary': 'Non-binary',
    'auth.register.gender.prefer_not_to_say': 'Prefer not to say',
    'auth.register.birthYear.label': 'Year of birth',
    'auth.register.birthYear.placeholder': 'YYYY',
    'auth.register.optional': 'Optional',
    'auth.register.error.invalidBirthYear': 'Enter a year between 1900 and today.',
    'auth.register.haveAccount': 'Already have an account?',
    'auth.register.signIn': 'Sign in',

    // Auth - Email Login Screen (hidden; agent + E2E testing only)
    'auth.login.title': 'Welcome Back',
    'auth.login.subtitle': 'Use your email and password to continue.',
    'auth.login.email.label': 'Email',
    'auth.login.email.placeholder': 'Email',
    'auth.login.password.label': 'Password',
    'auth.login.password.placeholder': 'Password',
    'auth.login.button': 'Log In',
    'auth.login.loading': 'Signing in...',
    'auth.login.error.missingFields': 'Enter your email and password.',
    'auth.login.error.invalidCredentials': 'Invalid email or password.',

    // Auth - Social Auth
    'auth.continueWithGoogle': 'Continue with Google',
    'auth.continueWithApple': 'Continue with Apple',
    'auth.continueWith': 'Continue with {{provider}}',
    'auth.error.oauthCancelled': 'Sign in was cancelled',
    'auth.error.oauthFailed': 'Sign in failed. Please try again.',
    'auth.error.sessionExpired': 'Your session has expired. Please sign in again.',
    'auth.callback.errorTitle': 'Authentication Error',
    'auth.callback.returnToLogin': 'Return to Sign In',
```

Note `auth.error.providerMismatch` and the `auth.signup.*` keys are gone — the guard is deleted in Task 9 and the reserved signup keys are superseded by `auth.register.*`.

- [ ] **Step 2: Verify the i18n test still passes**

Run: `pnpm test:unit src/lib/i18n/i18n.test.ts`
Expected: PASS.

- [ ] **Step 3: Typecheck**

Run: `pnpm tsc`
Expected: errors only in `src/app/(auth)/index.tsx` referencing the removed `auth.error.providerMismatch` — that call site is removed in Task 6. If the i18n module is typed loosely enough to produce no error, that is fine too.

- [ ] **Step 4: Commit**

```bash
git add src/lib/i18n/en.ts
git commit -m "feat(i18n): add email OTP and register copy"
```

---

### Task 6: Shared code-verification screen

Built before the entry screens so both have somewhere to navigate to.

**Files:**
- Create: `src/app/(auth)/verify.tsx`

**Interfaces:**
- Consumes: `verifyCode`, `sendLoginCode`, `sendRegisterCode` (Task 4); `readCooldown`, `writeCooldown`, `clearCooldown`, `recordSend`, `evaluateCooldown` (Task 3); `auth.otp.*` keys (Task 5).
- Produces: route `/(auth)/verify` accepting `?email=<string>&mode=login|register`.

- [ ] **Step 1: Create the screen**

```tsx
import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Text, YStack } from 'tamagui';
import { Spinner } from '@/components/ui';
import { sendLoginCode, verifyCode, type OtpErrorCode } from '@/lib/auth/emailOtp';
import {
  clearCooldown,
  evaluateCooldown,
  readCooldown,
  recordSend,
  writeCooldown,
} from '@/lib/auth/otpCooldown';

const ERROR_KEYS: Record<OtpErrorCode, string> = {
  no_account: 'auth.otp.error.noAccount',
  rate_limited: 'auth.otp.error.rateLimited',
  invalid_code: 'auth.otp.error.invalidCode',
  captcha_failed: 'auth.otp.error.captcha',
  unknown: 'auth.otp.error.generic',
};

export default function VerifyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { email = '' } = useLocalSearchParams<{ email?: string; mode?: string }>();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  // Poll the persisted ladder once a second so the countdown survives a reload.
  const refreshCooldown = useCallback(async () => {
    const state = await readCooldown(email);
    const decision = evaluateCooldown(state, Date.now());
    setWaitSeconds(decision.allowed ? 0 : Math.ceil(decision.waitMs / 1000));
  }, [email]);

  useEffect(() => {
    refreshCooldown();
    const interval = setInterval(refreshCooldown, 1000);
    return () => clearInterval(interval);
  }, [refreshCooldown]);

  const handleVerify = async () => {
    const trimmed = code.trim();
    setError('');

    if (trimmed.length !== 6) {
      setError(t('auth.otp.error.missingCode'));
      return;
    }

    setIsVerifying(true);
    try {
      const result = await verifyCode({ email, token: trimmed });
      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }
      // Session established; useSupabaseAuthSync picks it up and the root route redirects.
      await clearCooldown(email);
      router.replace('/(tabs)');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError('');
    const state = await readCooldown(email);
    const decision = evaluateCooldown(state, Date.now());

    if (!decision.allowed) {
      setError(t(decision.hardStopped ? 'auth.otp.error.hardStopped' : 'auth.otp.error.rateLimited'));
      return;
    }

    setIsResending(true);
    try {
      // Resend always uses the login path: by this point the account exists, because
      // GoTrue created it when the first code was sent.
      const result = await sendLoginCode({ email });
      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }
      await writeCooldown(email, recordSend(state, Date.now()));
      await refreshCooldown();
    } finally {
      setIsResending(false);
    }
  };

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="verify-container"
      data-testid="verify-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.otp.verify.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.otp.verify.subtitle', { email })}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Label htmlFor="code-input" color="$color">
            {t('auth.otp.code.label')}
          </Label>
          <Input
            id="code-input"
            placeholder={t('auth.otp.code.placeholder')}
            value={code}
            onChangeText={(next) => setCode(next.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            disabled={isVerifying}
            returnKeyType="done"
            onSubmitEditing={handleVerify}
            testID="code-input"
            data-testid="code-input"
            accessibilityLabel={t('auth.otp.code.label')}
          />
        </YStack>

        <Button
          onPress={handleVerify}
          disabled={isVerifying}
          backgroundColor="$primary"
          color="$textInverse"
          testID="verify-button"
          data-testid="verify-button"
          accessibilityLabel={t('auth.otp.submit')}>
          {t('auth.otp.submit')}
        </Button>

        {isVerifying ? <Spinner size="small" message={t('auth.otp.verifying')} /> : null}

        <Button
          chromeless
          onPress={handleResend}
          disabled={waitSeconds > 0 || isResending}
          color="$textMuted"
          testID="resend-button"
          data-testid="resend-button"
          accessibilityLabel={t('auth.otp.resend')}>
          {waitSeconds > 0
            ? t('auth.otp.resendIn', { seconds: waitSeconds })
            : t('auth.otp.resend')}
        </Button>

        <Text
          color="$textMuted"
          textAlign="center"
          onPress={() => router.replace('/(auth)')}
          cursor="pointer"
          testID="change-email-link"
          data-testid="change-email-link">
          {t('auth.otp.changeEmail')}
        </Text>

        {error ? (
          <Text color="$red10" textAlign="center" testID="feedback-error" data-testid="feedback-error">
            {error}
          </Text>
        ) : null}
      </YStack>
    </YStack>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `pnpm tsc`
Expected: no errors.

- [ ] **Step 3: Lint**

Run: `pnpm lint`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(auth)/verify.tsx"
git commit -m "feat(auth): add shared OTP code verification screen"
```

---

### Task 7: Login screen rework

**Files:**
- Modify: `src/app/(auth)/index.tsx` (full rewrite)

**Interfaces:**
- Consumes: `sendLoginCode` (Task 4), cooldown helpers (Task 3), `auth.unified.*` / `auth.otp.*` keys (Task 5), route `/(auth)/verify` (Task 6).
- Produces: route `/(auth)` with `email-input`, `send-code-button`, `google-auth-button`, `register-link`.

- [ ] **Step 1: Rewrite the screen**

```tsx
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Separator, Text, XStack, YStack } from 'tamagui';
import { SocialAuthButton, Spinner } from '@/components/ui';
import { sendLoginCode, type OtpErrorCode } from '@/lib/auth/emailOtp';
import { evaluateCooldown, readCooldown, recordSend, writeCooldown } from '@/lib/auth/otpCooldown';
import { startOAuthFlow } from '@/lib/auth/oauth';
import { features } from '@/lib/config/features';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ERROR_KEYS: Record<OtpErrorCode, string> = {
  no_account: 'auth.otp.error.noAccount',
  rate_limited: 'auth.otp.error.rateLimited',
  invalid_code: 'auth.otp.error.invalidCode',
  captcha_failed: 'auth.otp.error.captcha',
  unknown: 'auth.otp.error.generic',
};

/**
 * Unified auth entry.
 *
 * Email one-time code is the primary path; Google sits alongside it. This screen can
 * never create an account — `sendLoginCode` passes shouldCreateUser: false, so an
 * unknown address is bounced to the register screen instead.
 */
export default function UnifiedAuthScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [showRegisterHint, setShowRegisterHint] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);

  const handleSendCode = async () => {
    const trimmed = email.trim();
    setError('');
    setShowRegisterHint(false);

    if (!trimmed) {
      setError(t('auth.otp.error.missingEmail'));
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError(t('auth.otp.error.invalidEmail'));
      return;
    }

    const state = await readCooldown(trimmed);
    const decision = evaluateCooldown(state, Date.now());
    if (!decision.allowed) {
      setError(
        t(decision.hardStopped ? 'auth.otp.error.hardStopped' : 'auth.otp.error.rateLimited')
      );
      return;
    }

    setIsSending(true);
    try {
      const result = await sendLoginCode({ email: trimmed });

      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        setShowRegisterHint(result.code === 'no_account');
        return;
      }

      await writeCooldown(trimmed, recordSend(state, Date.now()));
      router.push({ pathname: '/(auth)/verify', params: { email: trimmed, mode: 'login' } });
    } finally {
      setIsSending(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError('');
    setShowRegisterHint(false);
    setIsOAuthLoading(true);

    try {
      const result = await startOAuthFlow({ provider });
      if (!result.success && result.error) {
        const cancelled = result.error.includes('cancel') || result.error.includes('dismiss');
        setError(t(cancelled ? 'auth.error.oauthCancelled' : 'auth.error.oauthFailed'));
      }
    } finally {
      setIsOAuthLoading(false);
    }
  };

  const goToRegister = () =>
    router.push({ pathname: '/(auth)/register', params: { email: email.trim() } });

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="auth-container"
      data-testid="auth-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.unified.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.unified.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Label htmlFor="email-input" color="$color">
            {t('auth.otp.email.label')}
          </Label>
          <Input
            id="email-input"
            placeholder={t('auth.otp.email.placeholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            disabled={isSending}
            returnKeyType="go"
            onSubmitEditing={handleSendCode}
            testID="email-input"
            data-testid="email-input"
            accessibilityLabel={t('auth.otp.email.label')}
          />
        </YStack>

        <Button
          onPress={handleSendCode}
          disabled={isSending}
          backgroundColor="$primary"
          color="$textInverse"
          testID="send-code-button"
          data-testid="send-code-button"
          accessibilityLabel={t('auth.otp.send')}>
          {t('auth.otp.send')}
        </Button>

        {isSending ? <Spinner size="small" message={t('auth.otp.sending')} /> : null}

        {error ? (
          <Text color="$red10" textAlign="center" testID="feedback-error" data-testid="feedback-error">
            {error}
          </Text>
        ) : null}

        {showRegisterHint ? (
          <Text
            color="$primary"
            textAlign="center"
            onPress={goToRegister}
            cursor="pointer"
            testID="register-from-error-link"
            data-testid="register-from-error-link">
            {t('auth.unified.createAccount')}
          </Text>
        ) : null}

        <XStack alignItems="center" gap="$3" marginVertical="$2">
          <Separator flex={1} />
          <Text color="$textMuted">{t('auth.unified.dividerOr')}</Text>
          <Separator flex={1} />
        </XStack>

        {isOAuthLoading ? (
          <YStack alignItems="center" padding="$4">
            <Spinner size="large" />
          </YStack>
        ) : (
          <>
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
          </>
        )}

        <XStack justifyContent="center" gap="$2" marginTop="$3">
          <Text color="$textMuted">{t('auth.unified.noAccountPrompt')}</Text>
          <Text
            color="$primary"
            onPress={goToRegister}
            cursor="pointer"
            testID="register-link"
            data-testid="register-link">
            {t('auth.unified.createAccount')}
          </Text>
        </XStack>
      </YStack>
    </YStack>
  );
}
```

The `params.error === 'provider_mismatch'` handling is gone — Task 9 removes the code that produced it.

- [ ] **Step 2: Typecheck and lint**

Run: `pnpm tsc && pnpm lint`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(auth)/index.tsx"
git commit -m "feat(auth): make email OTP the primary entry on the auth screen"
```

---

### Task 8: Register screen

**Files:**
- Create: `src/app/(auth)/register.tsx`

**Interfaces:**
- Consumes: `sendRegisterCode`, `GENDER_VALUES`, `Gender` (Task 4); cooldown helpers (Task 3); `auth.register.*` keys (Task 5); route `/(auth)/verify` (Task 6).
- Produces: route `/(auth)/register` accepting an optional `?email=` prefill.

- [ ] **Step 1: Create the screen**

```tsx
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Text, XStack, YStack } from 'tamagui';
import { SegmentedControl, Spinner, type SegmentOption } from '@/components/ui';
import {
  GENDER_VALUES,
  sendRegisterCode,
  type Gender,
  type OtpErrorCode,
} from '@/lib/auth/emailOtp';
import { evaluateCooldown, readCooldown, recordSend, writeCooldown } from '@/lib/auth/otpCooldown';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_BIRTH_YEAR = 1900;

const ERROR_KEYS: Record<OtpErrorCode, string> = {
  no_account: 'auth.otp.error.noAccount',
  rate_limited: 'auth.otp.error.rateLimited',
  invalid_code: 'auth.otp.error.invalidCode',
  captcha_failed: 'auth.otp.error.captcha',
  unknown: 'auth.otp.error.generic',
};

/**
 * Account creation.
 *
 * This is the only screen that can create a user. Everything except email is optional —
 * Google signups cannot supply these fields either, so nothing downstream may assume them.
 */
export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [birthYear, setBirthYear] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const genderOptions: SegmentOption[] = GENDER_VALUES.map((value) => ({
    value,
    label: t(`auth.register.gender.${value}`),
  }));

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    setError('');

    if (!trimmedEmail) {
      setError(t('auth.otp.error.missingEmail'));
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError(t('auth.otp.error.invalidEmail'));
      return;
    }

    let parsedBirthYear: number | null = null;
    if (birthYear.trim()) {
      const parsed = Number(birthYear.trim());
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(parsed) || parsed < MIN_BIRTH_YEAR || parsed > currentYear) {
        setError(t('auth.register.error.invalidBirthYear'));
        return;
      }
      parsedBirthYear = parsed;
    }

    const state = await readCooldown(trimmedEmail);
    const decision = evaluateCooldown(state, Date.now());
    if (!decision.allowed) {
      setError(
        t(decision.hardStopped ? 'auth.otp.error.hardStopped' : 'auth.otp.error.rateLimited')
      );
      return;
    }

    setIsSending(true);
    try {
      const result = await sendRegisterCode({
        email: trimmedEmail,
        profile: { displayName: name, gender, birthYear: parsedBirthYear },
      });

      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }

      await writeCooldown(trimmedEmail, recordSend(state, Date.now()));
      router.push({
        pathname: '/(auth)/verify',
        params: { email: trimmedEmail, mode: 'register' },
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="register-container"
      data-testid="register-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.register.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.register.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Label htmlFor="email-input" color="$color">
            {t('auth.otp.email.label')}
          </Label>
          <Input
            id="email-input"
            placeholder={t('auth.otp.email.placeholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            disabled={isSending}
            testID="email-input"
            data-testid="email-input"
            accessibilityLabel={t('auth.otp.email.label')}
          />
        </YStack>

        <YStack gap="$2">
          <XStack gap="$2" alignItems="center">
            <Label htmlFor="name-input" color="$color">
              {t('auth.register.name.label')}
            </Label>
            <Text color="$textMuted" fontSize="$2">
              {t('auth.register.optional')}
            </Text>
          </XStack>
          <Input
            id="name-input"
            placeholder={t('auth.register.name.placeholder')}
            value={name}
            onChangeText={setName}
            maxLength={80}
            disabled={isSending}
            testID="name-input"
            data-testid="name-input"
            accessibilityLabel={t('auth.register.name.label')}
          />
        </YStack>

        <YStack gap="$2">
          <XStack gap="$2" alignItems="center">
            <Label color="$color">{t('auth.register.gender.label')}</Label>
            <Text color="$textMuted" fontSize="$2">
              {t('auth.register.optional')}
            </Text>
          </XStack>
          <SegmentedControl
            options={genderOptions}
            value={gender}
            onChange={(value) => setGender(value === gender ? null : (value as Gender))}
            testID="gender-control"
          />
        </YStack>

        <YStack gap="$2">
          <XStack gap="$2" alignItems="center">
            <Label htmlFor="birth-year-input" color="$color">
              {t('auth.register.birthYear.label')}
            </Label>
            <Text color="$textMuted" fontSize="$2">
              {t('auth.register.optional')}
            </Text>
          </XStack>
          <Input
            id="birth-year-input"
            placeholder={t('auth.register.birthYear.placeholder')}
            value={birthYear}
            onChangeText={(next) => setBirthYear(next.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            disabled={isSending}
            testID="birth-year-input"
            data-testid="birth-year-input"
            accessibilityLabel={t('auth.register.birthYear.label')}
          />
        </YStack>

        <Button
          onPress={handleSubmit}
          disabled={isSending}
          backgroundColor="$primary"
          color="$textInverse"
          testID="send-code-button"
          data-testid="send-code-button"
          accessibilityLabel={t('auth.otp.send')}>
          {t('auth.otp.send')}
        </Button>

        {isSending ? <Spinner size="small" message={t('auth.otp.sending')} /> : null}

        {error ? (
          <Text color="$red10" textAlign="center" testID="feedback-error" data-testid="feedback-error">
            {error}
          </Text>
        ) : null}

        <XStack justifyContent="center" gap="$2" marginTop="$3">
          <Text color="$textMuted">{t('auth.register.haveAccount')}</Text>
          <Text
            color="$primary"
            onPress={() => router.replace('/(auth)')}
            cursor="pointer"
            testID="signin-link"
            data-testid="signin-link">
            {t('auth.register.signIn')}
          </Text>
        </XStack>
      </YStack>
    </YStack>
  );
}
```

- [ ] **Step 2: Check the SegmentedControl contract**

Open `src/components/ui/SegmentedControl.tsx` and confirm the `SegmentOption` shape and the `value`/`onChange` prop names match the usage above. If they differ, adapt the call site — do NOT change the shared component, it has other consumers. If it cannot express a nullable selection, replace it with a row of `Button`s that toggle `gender`, keeping `testID="gender-option-{value}"` on each.

- [ ] **Step 3: Typecheck and lint**

Run: `pnpm tsc && pnpm lint`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(auth)/register.tsx"
git commit -m "feat(auth): add register screen with optional profile fields"
```

---

### Task 9: Remove the provider-mismatch guard

Same verified email now means the same account regardless of method, so Supabase links identities and the guard becomes actively hostile — an email-registered user tapping Google would be signed out with no way to link.

**Files:**
- Modify: `src/lib/auth/callback.ts:24-45,116-135`
- Modify: `src/lib/auth/providerMatching.ts`
- Modify: `src/lib/auth/providerMatching.test.ts`
- Delete: `e2e/tests/auth-provider-mismatch.spec.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `handleAuthCallback` whose only redirect destination is `{ pathname: '/(tabs)' }`.

- [ ] **Step 1: Strip the guard from the callback**

In `src/lib/auth/callback.ts`:
- Delete the entire `detectProviderMismatchByEmail` function.
- Delete the `isProviderLinkedToUser` import, keeping `normalizeProvider` (used by `ensureProfileHasProvider`). Drop `isMeaningfulProvider` too — it was only used by the deleted function.
- Delete the whole `const email = user.email?.trim();` / `providerAlreadyLinked` / mismatch block, leaving `ensureProfileHasProvider` and the `update_last_login` RPC call in place.
- Narrow the `CallbackResult` type, since `/(auth)` is no longer a destination:

```typescript
export type CallbackResult =
  | { type: 'error'; message: string }
  | { type: 'redirect'; destination: { pathname: '/(tabs)' } };
```

Add a comment where the guard was:

```typescript
    // No provider-mismatch guard: a verified email identifies one account regardless of
    // which method verified it, and Supabase links the identities. `auth_provider` is now
    // a record of which method created the account, not a constraint.
```

- [ ] **Step 2: Simplify the callback route**

In `src/app/(auth)/auth/callback.tsx`, the `destination.pathname === '/(auth)'` branch is now unreachable. Replace the body of `handleCallback` after the error check with:

```typescript
      router.replace(result.destination.pathname);
```

- [ ] **Step 3: Remove the now-dead helper**

In `src/lib/auth/providerMatching.ts`, delete `isProviderLinkedToUser` and `isMeaningfulProvider`. Keep `normalizeProvider`. Delete the corresponding `describe` blocks from `src/lib/auth/providerMatching.test.ts`.

- [ ] **Step 4: Delete the obsolete E2E spec**

```bash
git rm e2e/tests/auth-provider-mismatch.spec.ts
```

- [ ] **Step 5: Verify nothing else references the removed symbols**

Run: `grep -rn "isProviderLinkedToUser\|isMeaningfulProvider\|provider_mismatch\|providerMismatch" src e2e`
Expected: no output.

- [ ] **Step 6: Typecheck, lint, unit tests**

Run: `pnpm tsc && pnpm lint && pnpm test:unit`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add -A src e2e
git commit -m "refactor(auth): drop provider-mismatch guard in favour of identity linking"
```

---

### Task 10: Turnstile widget

**Files:**
- Create: `src/components/ui/TurnstileWidget.tsx`
- Create: `src/components/ui/TurnstileWidget.native.tsx`
- Modify: `src/components/ui/index.ts`
- Modify: `src/lib/config/features.ts`
- Modify: `src/app/(auth)/index.tsx`, `src/app/(auth)/register.tsx`, `src/app/(auth)/email-login.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces: `<TurnstileWidget onToken={(token: string | null) => void} testID?: string />` and `features.turnstileSiteKey: string`.

**Design note.** Turnstile needs a real DOM node on web. Rather than putting a raw `div` in JSX (forbidden), the widget mounts into a Tamagui `YStack` via `ref` — react-native-web renders it as a div, so the third-party script gets its node without any DOM element appearing in app markup.

**Bypass contract.** When `EXPO_PUBLIC_TURNSTILE_SITE_KEY` is empty the widget renders nothing and immediately emits the token `'dev-bypass'`. This is safe because local and CI configure GoTrue with Cloudflare's always-passing test **secret**, which validates any token including that one. Production sets a real sitekey, so the real challenge renders. This also keeps CI working when the network to `challenges.cloudflare.com` is restricted.

- [ ] **Step 1: Add the sitekey to the feature config**

Append inside the `features` object in `src/lib/config/features.ts`:

```typescript
  /**
   * Cloudflare Turnstile sitekey.
   * Empty => TurnstileWidget bypasses and emits 'dev-bypass'. Safe only because local
   * and CI point GoTrue at Turnstile's always-passing test secret. Production MUST set
   * a real key, or captcha protection is effectively off.
   */
  turnstileSiteKey: process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '',
```

- [ ] **Step 2: Implement the web widget**

Create `src/components/ui/TurnstileWidget.tsx`:

```tsx
import { useEffect, useRef } from 'react';
import { YStack } from 'tamagui';
import { features } from '@/lib/config/features';

interface TurnstileWidgetProps {
  /** Called with a token on success, or null when the challenge expires. */
  onToken: (token: string | null) => void;
  testID?: string;
}

interface TurnstileApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
      theme: 'dark' | 'light' | 'auto';
    }
  ) => string;
  remove: (id: string) => void;
}

const SCRIPT_ID = 'cf-turnstile-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const loadScript = (): Promise<void> =>
  new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      if ((window as unknown as { turnstile?: TurnstileApi }).turnstile) resolve();
      else existing.addEventListener('load', () => resolve());
      return;
    }
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Turnstile'));
    document.head.appendChild(script);
  });

export function TurnstileWidget({ onToken, testID = 'turnstile-widget' }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!features.turnstileSiteKey) {
      onTokenRef.current('dev-bypass');
      return;
    }

    let widgetId: string | undefined;
    let cancelled = false;

    loadScript()
      .then(() => {
        const turnstile = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
        if (cancelled || !turnstile || !containerRef.current) return;
        widgetId = turnstile.render(containerRef.current, {
          sitekey: features.turnstileSiteKey,
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
          theme: 'dark',
        });
      })
      .catch(() => {
        if (!cancelled) onTokenRef.current(null);
      });

    return () => {
      cancelled = true;
      const turnstile = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (widgetId && turnstile) turnstile.remove(widgetId);
    };
  }, []);

  if (!features.turnstileSiteKey) return null;

  return (
    <YStack
      ref={containerRef as never}
      alignItems="center"
      testID={testID}
      data-testid={testID}
    />
  );
}
```

- [ ] **Step 3: Implement the native stub**

Create `src/components/ui/TurnstileWidget.native.tsx`:

```tsx
interface TurnstileWidgetProps {
  onToken: (token: string | null) => void;
  testID?: string;
}

/**
 * Turnstile has no native implementation yet — it needs react-native-webview, which the
 * project does not depend on, and there is no EAS build to test it against.
 *
 * This throws rather than returning null on purpose. Returning null would ship a native
 * build whose auth screens silently send tokenless requests that GoTrue rejects with an
 * error the user cannot act on. Failing at render makes the gap impossible to miss.
 *
 * Until this is implemented, native builds must offer Google sign-in only.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function TurnstileWidget(_props: TurnstileWidgetProps): never {
  throw new Error(
    'TurnstileWidget is not implemented on native. Email auth is web-only until a ' +
      'react-native-webview implementation exists. Use Google sign-in on native.'
  );
}
```

- [ ] **Step 4: Export it**

Add to `src/components/ui/index.ts`, after the `SocialAuthButton` export:

```typescript
export { TurnstileWidget } from './TurnstileWidget';
```

- [ ] **Step 5: Wire it into the four screens**

`verify.tsx` is included because its **resend** button calls `sendLoginCode`, which captcha
covers just like the initial send — without a widget there, every resend would fail once Task 11
lands.

In each of `src/app/(auth)/index.tsx`, `src/app/(auth)/register.tsx`,
`src/app/(auth)/verify.tsx` and `src/app/(auth)/email-login.tsx`:

1. Import `TurnstileWidget` from `@/components/ui`.
2. Add state: `const [captchaToken, setCaptchaToken] = useState<string | null>(null);`
3. Render `<TurnstileWidget onToken={setCaptchaToken} />` directly above the submit button.
4. Guard the submit handler, right after the email validation:

```typescript
    if (!captchaToken) {
      setError(t('auth.otp.error.captcha'));
      return;
    }
```

5. Pass it through:
   - `index.tsx`: `sendLoginCode({ email: trimmed, captchaToken })`
   - `register.tsx`: `sendRegisterCode({ email: trimmedEmail, profile: {...}, captchaToken })`
   - `email-login.tsx`: `signInWithEmail({ email: trimmedEmail, password, captchaToken })`
   - `verify.tsx`: `sendLoginCode({ email, captchaToken })` inside `handleResend` only —
     `handleVerify` calls `verifyOtp`, which captcha does not cover. Render the widget above
     the resend button, and guard `handleResend` (not `handleVerify`) on a missing token.

6. In `src/lib/auth/emailLogin.ts`, add `captchaToken` to `EmailLoginOptions` and pass it:

```typescript
interface EmailLoginOptions {
  email: string;
  password: string;
  captchaToken?: string;
}

// ...
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    });
```

- [ ] **Step 6: Typecheck and lint**

Run: `pnpm tsc && pnpm lint`
Expected: clean.

- [ ] **Step 7: Verify the bypass renders nothing and unblocks submit**

```bash
pnpm build:web
```

Then with `EXPO_PUBLIC_TURNSTILE_SITE_KEY` unset, load `http://127.0.0.1:8081/` (via `pnpm exec serve -s dist -l tcp://127.0.0.1:8081`) and confirm no Turnstile iframe appears and the Send code button submits.

- [ ] **Step 8: Commit**

```bash
git add src/components/ui src/lib/config/features.ts src/lib/auth/emailLogin.ts "src/app/(auth)"
git commit -m "feat(auth): add Turnstile widget with dev bypass and native guard"
```

---

### Task 11: Enable captcha and repair the E2E auth setup

The riskiest step, kept separate so it can be reverted alone. Turning captcha on is project-wide and immediately affects `signInWithPassword`, which every authenticated E2E spec depends on.

**Files:**
- Modify: `supabase/config.toml`
- Modify: `e2e/global-setup.ts:104-108`
- Modify: `e2e/tests/quests.spec.ts:32`
- Modify: `.env.example` (create if absent)

**Interfaces:**
- Consumes: `features.turnstileSiteKey` (Task 10).
- Produces: GoTrue rejecting tokenless auth requests; E2E passing a dummy token that the test secret accepts.

- [ ] **Step 1: Verify a dummy token is accepted under the test secret**

Do this **before** changing any test code — if it fails, the rest of this task changes shape.

Add to `supabase/config.toml` after the `[auth.rate_limit]` block:

```toml
[auth.captcha]
enabled = true
provider = "turnstile"
# Local + CI use Cloudflare's ALWAYS-PASSING test secret, which validates any token
# (including the widget's 'dev-bypass'). Production MUST override this with a real secret.
secret = "env(SUPABASE_AUTH_CAPTCHA_SECRET)"
```

Add to `.env.local`:

```bash
SUPABASE_AUTH_CAPTCHA_SECRET=1x0000000000000000000000000000000AA
```

Restart and probe:

```bash
export PATH=/Applications/Docker.app/Contents/Resources/bin:$PATH
export DOCKER_HOST=unix://$HOME/.docker/run/docker.sock
source .env.local && pnpm exec supabase stop && pnpm exec supabase start
ANON=$(pnpm exec supabase status -o json | python3 -c 'import json,sys;print(json.load(sys.stdin)["ANON_KEY"])')
curl -s -o /dev/null -w "with token: %{http_code}\n" -X POST "http://127.0.0.1:54321/auth/v1/otp" \
  -H "apikey: $ANON" -H "Content-Type: application/json" \
  -d '{"email":"captcha@test.com","create_user":true,"gotrue_meta_security":{"captcha_token":"dev-bypass"}}'
curl -s -o /dev/null -w "without token: %{http_code}\n" -X POST "http://127.0.0.1:54321/auth/v1/otp" \
  -H "apikey: $ANON" -H "Content-Type: application/json" \
  -d '{"email":"captcha2@test.com","create_user":true}'
```

Expected: `with token: 200` and `without token: 400`.

**If the dummy token is rejected (both 400):** stop and escalate. The fallback is a shared `e2e/helpers/turnstile.ts` that fetches a real token from Cloudflare's test endpoint, and the widget bypass in Task 10 must be replaced by rendering the real test-sitekey widget.

- [ ] **Step 2: Check whether Google OAuth still works**

Load `http://127.0.0.1:8081/` and click the Google button. Expected: it still redirects to the Google authorize URL. Captcha applies to token-issuing POST endpoints, not the OAuth authorize redirect — but confirm rather than assume. If it now fails, escalate: the options are a Turnstile widget gating the Google button too, or reverting captcha to register-only via a proxy Edge Function (which the design rejected for good reasons).

- [ ] **Step 3: Pass a token from the Node-side E2E setup**

`e2e/global-setup.ts` runs outside a browser and cannot render a widget. In `e2e/global-setup.ts`, change the sign-in call:

```typescript
  // Captcha is enabled project-wide. This runs outside a browser so it cannot render a
  // widget; local + CI point GoTrue at Turnstile's always-passing test secret, which
  // accepts any token.
  const { data, error } = await supabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword,
    options: { captchaToken: 'e2e-bypass' },
  });
```

Apply the identical change at `e2e/tests/quests.spec.ts:32`.

- [ ] **Step 4: Document the env vars**

Create or update `.env.example`:

```bash
# Cloudflare Turnstile.
# Local/CI: leave EXPO_PUBLIC_TURNSTILE_SITE_KEY unset to use the widget's dev bypass,
# and set the always-passing test secret below.
# Production: set BOTH to real values from the Cloudflare dashboard.
EXPO_PUBLIC_TURNSTILE_SITE_KEY=
SUPABASE_AUTH_CAPTCHA_SECRET=1x0000000000000000000000000000000AA
```

- [ ] **Step 5: Run the full existing E2E suite**

```bash
pnpm build:web
pnpm test
```

Expected: same pass/skip profile as before this branch. Any newly failing spec is a captcha regression and must be fixed before committing.

- [ ] **Step 6: Commit**

```bash
git add supabase/config.toml e2e/global-setup.ts e2e/tests/quests.spec.ts .env.example
git commit -m "feat(auth): enable Turnstile captcha, adapt E2E auth setup"
```

---

### Task 12: E2E coverage

**Files:**
- Create: `e2e/tests/auth-email-otp.spec.ts`
- Modify: `e2e/tests/auth-unified.spec.ts`

**Interfaces:**
- Consumes: every prior task.
- Produces: E2E coverage per Constitution I.

- [ ] **Step 1: Fix the contradicted assertions in the existing spec**

`e2e/tests/auth-unified.spec.ts` asserts the screen has no sign-up affordance, which this feature deliberately adds. Replace the `'no separate login/signup links visible'` test with:

```typescript
  test('offers both email and Google entry points', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByTestId('email-input')).toBeVisible();
    await expect(page.getByTestId('send-code-button')).toBeVisible();
    await expect(page.getByTestId('google-auth-button')).toBeVisible();
    await expect(page.getByTestId('register-link')).toBeVisible();
  });
```

Leave the other tests in that file unchanged.

- [ ] **Step 2: Write the new spec**

Create `e2e/tests/auth-email-otp.spec.ts`:

```typescript
import { expect, test, type Page } from '@playwright/test';

// The local mail catcher is Mailpit, NOT Inbucket — the `[inbucket]` key in config.toml is
// legacy naming. API: GET /api/v1/messages (list), GET /api/v1/message/{ID} (detail).
const MAILPIT_URL = 'http://127.0.0.1:54324';

interface MailpitMessage {
  ID: string;
  To: { Address: string }[];
}

/** Local-only: the round-trip tests need Mailpit, which does not exist against remote Supabase. */
const hasMailpit = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${MAILPIT_URL}/api/v1/messages`);
    return response.ok;
  } catch {
    return false;
  }
};

const uniqueEmail = (prefix: string) => `${prefix}-${Date.now()}@e2e.test`;

/** Poll Mailpit for the newest message to `email` and pull the 6-digit code out of it. */
const readCode = async (email: string): Promise<string> => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const listResponse = await fetch(`${MAILPIT_URL}/api/v1/messages`);
    if (listResponse.ok) {
      const { messages } = (await listResponse.json()) as { messages: MailpitMessage[] };
      // Mailpit returns newest first; match on recipient so parallel specs don't cross-talk.
      const match = messages.find((m) =>
        m.To.some((to) => to.Address.toLowerCase() === email.toLowerCase())
      );
      if (match) {
        const detail = (await (
          await fetch(`${MAILPIT_URL}/api/v1/message/${match.ID}`)
        ).json()) as { HTML?: string; Text?: string };
        const body = `${detail.HTML ?? ''}${detail.Text ?? ''}`;
        const code = body.match(/\b\d{6}\b/);
        if (code) return code[0];
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No OTP code arrived for ${email}`);
};

const submitEmail = async (page: Page, email: string) => {
  await page.getByTestId('email-input').fill(email);
  await page.getByTestId('send-code-button').click();
};

test.describe('Email OTP - login screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('requires an email address', async ({ page }) => {
    await page.getByTestId('send-code-button').click();
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter your email address.');
  });

  test('rejects a malformed email address', async ({ page }) => {
    await submitEmail(page, 'not-an-email');
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter a valid email address.');
  });

  test('offers registration when the account does not exist', async ({ page }) => {
    await submitEmail(page, uniqueEmail('nobody'));
    await expect(page.getByTestId('feedback-error')).toHaveText('No account with that email.');
    await expect(page.getByTestId('register-from-error-link')).toBeVisible();
  });

  test('navigates to the register screen and carries the typed email', async ({ page }) => {
    const email = uniqueEmail('carry');
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('register-link').click();

    await expect(page.getByTestId('register-container')).toBeVisible();
    await expect(page.getByTestId('email-input')).toHaveValue(email);
  });
});

test.describe('Email OTP - register screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');
  });

  test('requires an email address', async ({ page }) => {
    await page.getByTestId('send-code-button').click();
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter your email address.');
  });

  test('rejects an implausible birth year', async ({ page }) => {
    await page.getByTestId('email-input').fill(uniqueEmail('year'));
    await page.getByTestId('birth-year-input').fill('1800');
    await page.getByTestId('send-code-button').click();
    await expect(page.getByTestId('feedback-error')).toHaveText(
      'Enter a year between 1900 and today.'
    );
  });
});

test.describe('Email OTP - full round trip', () => {
  test.skip(async () => !(await hasMailpit()), 'Mailpit not reachable (remote Supabase)');

  test('registers, verifies the emailed code, and lands on the dashboard', async ({ page }) => {
    const email = uniqueEmail('signup');

    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');

    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('name-input').fill('E2E Tester');
    await page.getByTestId('send-code-button').click();

    await expect(page.getByTestId('verify-container')).toBeVisible({ timeout: 15000 });

    const code = await readCode(email);
    await page.getByTestId('code-input').fill(code);
    await page.getByTestId('verify-button').click();

    await expect(page).toHaveURL(/\/(\(tabs\))?$|\/course|\/lessons/, { timeout: 15000 });
    await expect(page.getByTestId('auth-container')).not.toBeVisible();
  });

  test('rejects a wrong code', async ({ page }) => {
    const email = uniqueEmail('badcode');

    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('send-code-button').click();

    await expect(page.getByTestId('verify-container')).toBeVisible({ timeout: 15000 });

    await page.getByTestId('code-input').fill('000000');
    await page.getByTestId('verify-button').click();

    await expect(page.getByTestId('feedback-error')).toHaveText(
      'That code is wrong or has expired. Request a new one.'
    );
  });

  test('disables resend behind a countdown', async ({ page }) => {
    const email = uniqueEmail('cooldown');

    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('send-code-button').click();

    await expect(page.getByTestId('verify-container')).toBeVisible({ timeout: 15000 });

    const resend = page.getByTestId('resend-button');
    await expect(resend).toBeDisabled();
    await expect(resend).toContainText(/Resend in \d+s/);
  });
});
```

- [ ] **Step 3: Build and run the new spec**

```bash
pnpm build:web
pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium e2e/tests/auth-email-otp.spec.ts
```

Expected: all pass. If the round-trip tests fail on the redirect assertion, check the actual post-login URL and tighten the regex — do not weaken it to always match.

- [ ] **Step 4: Run the whole suite**

```bash
pnpm test
```

Expected: no regressions against the pre-branch baseline.

- [ ] **Step 5: Commit**

```bash
git add e2e/tests
git commit -m "test(auth): cover email OTP login, register, and verification flows"
```

---

### Task 13: Documentation

**Files:**
- Modify: `docs/specs/INDEX.md`
- Modify: `CLAUDE.md`

- [ ] **Step 1: Index the plan**

Per `docs/specs/CLAUDE.md`, a plan joins the Plans table only once implemented — which is now. Add a row to the Plans table in `docs/specs/INDEX.md`:

```markdown
| [plans/2026-08-04-email-otp-auth.md](plans/2026-08-04-email-otp-auth.md) | Email one-time-code login as the primary entry, with Google alongside. Split flows: login (`shouldCreateUser: false`, existing accounts only) and register (creates the account, collects optional `display_name`/`gender`/`birth_year` into `raw_user_meta_data`, sanitized by `handle_new_user()`). Anti-abuse via tightened GoTrue rate limits, project-wide Cloudflare Turnstile, and a client-side escalating resend cooldown. Provider-mismatch guard removed in favour of Supabase identity linking. Turnstile is web-only; native throws until a `react-native-webview` implementation exists. Design: [plans/2026-08-04-email-otp-auth-design.md](plans/2026-08-04-email-otp-auth-design.md). |
```

- [ ] **Step 2: Update the local testing note**

In `CLAUDE.md`, replace the "Local testing via browser" section with:

```markdown
## Local testing via browser
Hidden email+password login at `/email-login` for local agent testing.
Local test credentials: user `test@eql.com`, password `test`.

Captcha is enabled project-wide, so auth calls need a token. Locally, leave
`EXPO_PUBLIC_TURNSTILE_SITE_KEY` unset — `TurnstileWidget` then emits `'dev-bypass'`, which
GoTrue accepts because `SUPABASE_AUTH_CAPTCHA_SECRET` is Turnstile's always-passing test
secret. Production sets both to real Cloudflare values.

The real user-facing path is email OTP at `/` — needs a code from Mailpit
(http://127.0.0.1:54324), so `/email-login` stays faster for agents.
```

- [ ] **Step 3: Commit**

```bash
git add docs/specs/INDEX.md CLAUDE.md
git commit -m "docs(auth): index the email OTP plan, document local captcha bypass"
```

---

## Self-Review

**Spec coverage.** Every design section maps to a task: flows → 6/7/8; anti-abuse layer 1 → 2 and 11; layer 2 → 10 and 11; layer 3 → 3; data model → 1; code structure → 4/9/10; testing → 3/4/12; prerequisites → 2 (documented) and 11 (env vars). Account linking → 9.

**Deliberately out of scope,** per the design's Deferred section: native Turnstile, cleanup of unconfirmed abandoned-registration rows, Apple OAuth changes, and actually provisioning Resend/Cloudflare accounts (external, documented in Task 2 Step 5 and Task 11 Step 4).

**Known risk.** Task 11 Step 1 is a genuine unknown — if GoTrue rejects a dummy token under the always-passing test secret, Tasks 10 and 11 both change shape. That step is ordered first within its task and has an explicit escalation path.
