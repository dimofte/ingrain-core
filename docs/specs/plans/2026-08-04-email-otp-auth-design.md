# Email OTP Authentication — Design

**Date:** 2026-08-04
**Status:** Design approved; implementation plan pending.
**Scope:** `../ui` only, plus Supabase project configuration and two external service setups.

## Context

Today the app has a single OAuth-only entry screen ([`src/app/(auth)/index.tsx`](../../../src/app/(auth)/index.tsx))
offering Google, with Apple behind `features.appleAuth`. A hidden email+password page
([`src/app/(auth)/email-login.tsx`](../../../src/app/(auth)/email-login.tsx)) exists solely for
local agent and E2E testing.

This design makes **email one-time-code login the primary way into the app**, with Google kept
alongside it. Users who cannot or will not use a Google account currently have no route in at all.

## Decisions

| Decision | Choice |
|---|---|
| Role of email OTP | Primary entry; Google stays alongside it |
| Verification style | 6-digit code typed into the app — no magic link |
| New accounts | Yes, but via a **separate register flow** (see below) |
| Anti-abuse | Tightened GoTrue limits + Cloudflare Turnstile + client-side cooldown ladder |
| Profile fields | `display_name`, `gender`, `birth_year` — **all optional**, on both flows |
| Provider mismatch | Guard removed; same verified email = same account regardless of method |
| SMTP | Resend |
| Turnstile on native | Web only for now; native deferred behind a loud guard |

### Why a split login/register flow

A single combined entry with `shouldCreateUser: true` lets anyone trigger a signup email to any
address they like. Splitting the flows means the login path uses `shouldCreateUser: false` and
can never create an account, and the account-creating path is the only one carrying a Turnstile
challenge.

### Why magic links were rejected

A code works identically on web and native, needs no deep-link or redirect handling, and keeps
the user in the tab or app they started in. Magic links break when the link opens in a different
browser than the one that requested it.

## Flows

### Login (existing users)

1. `(auth)/index.tsx` — user types email, clears the Turnstile widget, taps **Send code**.
2. `sendLoginCode({ email, captchaToken })` →
   `signInWithOtp({ email, options: { shouldCreateUser: false, captchaToken } })`.
3. On success → `(auth)/verify?email=…&mode=login`.
4. Unknown email → GoTrue errors; screen shows "No account with that email" and a link that
   carries the typed email into the register screen.

### Register (new users)

1. `(auth)/register.tsx` — email (required), display name, gender, birth year (all optional),
   Turnstile widget.
2. `sendRegisterCode({ email, profile, captchaToken })` →
   `signInWithOtp({ email, options: { shouldCreateUser: true, captchaToken, data: profile } })`.
3. On success → `(auth)/verify?email=…&mode=register`.

### Verify (shared)

1. `(auth)/verify.tsx` — single 6-digit input, `maxLength={6}`, `keyboardType="number-pad"`,
   `textContentType="oneTimeCode"` (gives iOS autofill for free). A six-box widget is deliberately
   **not** built — it is more code for no functional gain.
2. `verifyCode({ email, token })` → `verifyOtp({ email, token, type: 'email' })`.
3. Session established → `useSupabaseAuthSync` picks it up → root `index.tsx` redirects to `(tabs)`.
4. Resend button gated by the cooldown ladder, showing a live countdown.

### User enumeration — accepted trade-off

`shouldCreateUser: false` reveals which emails have accounts. The privacy-preserving alternative
("if that email has an account, we sent a code") strands genuine new users at a code screen
waiting for an email that will never arrive. This design takes the explicit path, as most
consumer apps do. Revisit if the app's threat model changes.

### Abandoned registrations leave rows

GoTrue inserts the `auth.users` row when the code is **sent**, not when it is verified — so an
abandoned registration fires `on_auth_user_created` and leaves an unconfirmed `public.users` row
plus a `user_streaks` row. This degrades gracefully: that person's next *login* attempt succeeds,
because `shouldCreateUser: false` sees an existing user. Turnstile is what keeps the volume down.
No cleanup job is in scope.

## Anti-abuse

Layered, because the layers protect against different things.

### Layer 1 — GoTrue config (the real floor)

The anon key ships in the web bundle, so an attacker can `POST /auth/v1/otp` directly. Only
GoTrue's own configuration binds on such a call. An Edge Function proxy was considered and
**rejected**: it is bypassable in one `curl` and would add a table, an endpoint and a deploy for
protection that does not hold.

```toml
[auth.email]
max_frequency = "60s"        # was "1s" — per-address floor between sends
otp_expiry    = 600          # was 3600 — 10 minute code lifetime

[auth.rate_limit]
sign_in_sign_ups    = 10     # was 30 — per 5 min per IP
token_verifications = 10     # was 30 — per 5 min per IP, brute-force guard
email_sent          = 30     # per hour, project-wide

[auth.captcha]
enabled  = true
provider = "turnstile"
secret   = "env(SUPABASE_AUTH_CAPTCHA_SECRET)"
```

Two limits are deliberately not tighter:

- `sign_in_sign_ups` is per-IP across **all** methods including Google, so a shared office NAT
  shares the budget. 10 per 5 minutes is comfortable for individuals and survives a small office.
- `email_sent` is **project-wide**. Set it too low and an attacker burns the hourly quota and
  locks out every legitimate login. It stays generous on purpose; the per-address and per-IP
  limits do the actual work.

### Layer 2 — Turnstile (the only unbypassable gate)

With `auth.captcha.enabled`, GoTrue rejects any `/otp` request without a valid token — direct
`curl` included. This is the reason it is in scope rather than deferred.

`auth.captcha.enabled` is **project-wide** — it cannot be scoped to one flow. Once on, GoTrue
requires a valid token on every auth method it covers, so **both** the login and register screens
carry a widget, as does the `/email-login` password page. There is no configuration that
challenges account creation while leaving code-sending to existing accounts unchallenged.

This is a deliberate cost: the login screen gains a challenge it would not otherwise need, in
exchange for the register endpoint being genuinely closed to scripted abuse.

### Layer 3 — client cooldown ladder (UX, not security)

`src/lib/auth/otpCooldown.ts`: 60s → 5 min → 15 min → hard stop for that address for 1 hour.
Persisted in AsyncStorage keyed by email so a page reload does not reset it. Counter clears on
successful verification. A scripted attacker ignores this entirely; it exists to stop accidental
and casual hammering, and to give the user a countdown instead of an opaque GoTrue error.

Pure policy function, separated from storage, so it is unit-testable — this is the one piece of
new logic that warrants a Jest test under the project's "business logic only" rule.

### Knock-on: captcha breaks the existing password path

Enabling captcha project-wide means `signInWithPassword` also starts requiring a token, which
breaks `e2e/global-setup.ts:105`, `e2e/tests/quests.spec.ts:32`, and the `/email-login` page.

Resolution: Cloudflare publishes always-passing test keys. Local and CI use them; production uses
real keys.

| Environment | Sitekey | Secret |
|---|---|---|
| local + CI | `1x00000000000000000000AA` | `1x0000000000000000000000000000000AA` |
| production | real | real |

Whether the Google OAuth **redirect** also requires a token is unverified. GoTrue applies captcha
to token-issuing POST endpoints rather than the authorize redirect, but this must be confirmed
against a running instance during implementation, before the config lands.

## Data model

`supabase/schemas/tables.sql` — two new nullable columns on `public.users`:

```sql
gender     TEXT     CHECK (gender IN ('female','male','non_binary','prefer_not_to_say')),
birth_year SMALLINT CHECK (birth_year BETWEEN 1900 AND 2100)
```

Birth year rather than age, because age goes stale in the row. Both nullable and both remain
null for Google signups — nothing consuming them may assume a value.

`handle_new_user()` in `supabase/schemas/functions.sql` reads both from `raw_user_meta_data`.
That metadata is **client-supplied and unvalidated**, so the trigger sanitizes rather than trusts:

- gender — whitelist against the allowed set, else null.
- birth year — safe cast. A raw `::smallint` on attacker-controlled text throws, and a throw
  inside this trigger aborts the whole signup and leaves the account unusable.
- display name — `left(…, 80)`.

Workflow per the schema-first rule: edit schema files → `supabase stop` → `supabase db diff -f
email_otp_profile_fields` → review against the migration checklist → `supabase db reset` →
`pnpm db:types`. The trigger *function* lives in `functions.sql` and is diffable; the trigger
itself is unchanged, so no manual auth-trigger migration is needed this time.

## Code structure

### New

- `src/lib/auth/emailOtp.ts` — `sendLoginCode`, `sendRegisterCode`, `verifyCode`. All return the
  `{ success, error }` shape already used by `oauth.ts` and `emailLogin.ts`.
- `src/lib/auth/otpCooldown.ts` — cooldown ladder policy + AsyncStorage persistence.
- `src/app/(auth)/register.tsx`, `src/app/(auth)/verify.tsx`.
- `src/components/ui/TurnstileWidget.tsx` — web implementation.
- `src/components/ui/TurnstileWidget.native.tsx` — throws a clear "not implemented" error.

### Changed

- `src/app/(auth)/index.tsx` — email field + Turnstile widget + Send code as primary CTA,
  divider, Google below, register link at the bottom.
- `src/app/(auth)/email-login.tsx` — gains a Turnstile widget and passes `captchaToken` to
  `signInWithPassword`, since captcha is project-wide. With the local/CI test keys this is
  transparent to agents and E2E.
- `src/lib/auth/callback.ts` — delete `detectProviderMismatchByEmail` and its branch. Keep
  `ensureProfileHasProvider` and the `update_last_login` RPC call.
- `src/lib/auth/providerMatching.ts` — `isProviderLinkedToUser` becomes dead once the guard is
  gone; remove it and its tests. `normalizeProvider` and `isMeaningfulProvider` stay in use.
- `src/lib/i18n/en.ts` — new `auth.otp.*` and `auth.register.*` keys.
- `supabase/config.toml`, `supabase/schemas/tables.sql`, `supabase/schemas/functions.sql`.

### Removed

- `e2e/tests/auth-provider-mismatch.spec.ts` — tests behaviour this design deletes.

### Kept

`email-login.tsx` stays (with the captcha change above). It gives agents and E2E a way in without
an email round-trip, and is already documented in the root `CLAUDE.md`.

`e2e/global-setup.ts` and `e2e/tests/quests.spec.ts` call `signInWithPassword` directly from
Node, outside a browser, so they cannot render a widget. With the always-passing test secret the
token is not actually validated, so passing a dummy string satisfies GoTrue. This must be
confirmed early — if GoTrue rejects a dummy token even under the test secret, every existing
authenticated E2E spec breaks and the fix is a shared helper that mints a real test token.

## Account linking

The provider-mismatch guard is removed. A verified email identifies one account regardless of
which method verified it, and Supabase links the identities. `users.auth_provider` degrades from
an enforced constraint to a record of which method created the account.

This matters more now than it did: without the change, anyone registering by email and later
tapping the Google button would be signed out with `provider_mismatch` and given no way to link.

## Testing

Per the constitution, Playwright E2E is primary.

**`e2e/tests/auth-email-otp.spec.ts`** — the full round trip runs locally by reading real codes
out of Inbucket (already enabled, port 54324): send → read the code from the inbox → verify →
land on the dashboard. Against remote Supabase in CI there is no Inbucket, so the round-trip
specs skip via the existing `hasE2EAuth` guard pattern, while these still run everywhere:

- login screen renders email field, send button and Google button
- unknown email on login shows the "no account" message and the register link
- register form validation — email required, other three genuinely skippable
- cooldown countdown appears and the resend button is disabled while it runs

**Unit (Jest):** `otpCooldown.test.ts` — ladder escalation, persistence across reload, reset on
success, hard-stop expiry.

Existing auth specs (`auth-login`, `auth-logout`, `auth-session-persistence`, `auth-unified`)
need review: `auth-unified.spec.ts` asserts the screen has no email affordances, which this
design contradicts.

## Prerequisites

All external, all blocking, none of them code:

1. **Resend** account, verified sending domain, SMTP credentials into the Supabase project
   settings **and** `[auth.email.smtp]` locally. Supabase's built-in email service is test-only
   (~2/hour, unreliable delivery to arbitrary addresses) and cannot carry a primary login.
2. **Turnstile** site → `EXPO_PUBLIC_TURNSTILE_SITE_KEY` and `SUPABASE_AUTH_CAPTCHA_SECRET`.
3. **Magic Link email template must be customized to include `{{ .Token }}`.** The stock template
   contains only a confirmation URL — without this change the email arrives with no code in it
   and the entire feature is silently broken.
4. Mirror the rate-limit and captcha settings in the remote Supabase dashboard. `config.toml`
   drives local only.

## Deferred

- **Turnstile on native.** No `react-native-webview` dependency and no `eas.json`, so native is
  not built or shipped today. The native widget throws loudly rather than silently letting
  unprotected sends through. Note this means **no email flow works on native** once captcha is
  on, since GoTrue will reject tokenless sends — native users keep Google until this is done.
  Revisit when native ships.
- **Cleanup of unconfirmed abandoned-registration rows.**
- **Apple OAuth** — unchanged, still behind `features.appleAuth`.
