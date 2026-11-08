# CI E2E breaks when captcha is switched on — options and fix

> **Superseded (2026-11-08):** the Supabase captcha problem is gone. CI E2E runs against the API's own local stack, and the API uses Turnstile's always-pass secret (`TURNSTILE_SECRET`) there. See `docs/specs/plans/2026-11-07-fastify-migration.md`.

**Status:** open issue, not yet fixed. Written 2026-08-06.

> **Update 2026-08-07 — this is now live, but not urgent.** Production captcha was switched
> on (see `[remotes.prod.auth.captcha]`), so the failure described below is no longer
> hypothetical: `global-setup.ts` sends `'e2e-bypass'` and a real Turnstile secret rejects it.
>
> Severity is lower than this document assumed, because neither E2E workflow runs on its own:
> `e2e-chromium.yml` and `e2e-full.yml` are `workflow_dispatch` plus the `run-e2e` PR label,
> and `ci.yml` has autorun commented out. So nothing goes red until somebody asks for a run —
> at which point every authenticated spec fails. Option B below is the only one available
> until a QA project exists.

**One-line summary:** the automated test suite signs in without a browser, so the moment we
require a captcha it gets refused and every logged-in test fails.

---

## Part 1 — In plain terms

### What's broken

Our automated tests need to be signed in as a test user before they can check anything
behind the login screen. They do that in the fastest way possible: they ask the server for a
session directly, in the background, without opening a login page and typing into it.

A captcha exists to prove "a real person is using a real browser right now". Our test setup is
neither of those things at that moment — it's a script talking to the server. So once the
captcha is required, the server correctly refuses the test's sign-in. Every test that needs a
logged-in user then fails.

Nothing is actually wrong with the app when this happens. The tests are being turned away by a
security feature that is working exactly as designed.

### Why it works today

Purely by accident of configuration: the environment the tests run against has the captcha
switched off. Tests currently send a made-up placeholder instead of a real captcha answer, and
the server doesn't check it. Turn the captcha on and that placeholder stops being accepted.

There's a second problem hiding behind the first: the tests today run against the **production**
project — the same one real users log into. Moving them to a separate QA environment is worth
doing on its own merits, and it also happens to unlock the cleanest fix below.

### The recommended fix

Cloudflare publishes a special pair of "test" captcha keys. They look and behave exactly like
real ones — the captcha box appears on the page, the browser really does contact Cloudflare —
except the answer is always accepted, whatever it is.

Put those test keys in the QA environment. Then:

- The captcha is genuinely **switched on** in QA, configured the same way as production, so QA
  stops being a place where captcha problems can hide.
- The real captcha box loads on the QA site, so a repeat of the CSP bug that broke production on
  2026-08-06 would be caught in QA first.
- The tests' placeholder answer is accepted, so **nothing in the test code has to change**.

Production keeps its real keys and real enforcement. The only prerequisite is that CI points at
a QA project instead of production.

### What's not great about it

- **The captcha is not really tested.** QA proves the box appears and the plumbing works; it
  never proves a wrong answer gets rejected, because in QA every answer is right. Only
  production runs the real check, and the first real proof it works is a human logging in.
- **QA and production are no longer identical.** They differ by exactly one setting — which key
  pair is in use. That difference has to stay documented and obvious, or someone eventually
  copies QA's settings to production and quietly disables protection for everyone.
- **It needs the QA environment to exist first.** Until then this option isn't available, and
  we're on one of the fallbacks below.
- **Test keys can be mistaken for real ones.** They are visibly dummy values, but they must
  never end up in a production config. The `[remotes.*]` blocks in `supabase/config.toml` are
  the guard.

### The fallbacks, if we don't get a QA environment soon

**Give the tests an admin key.** The test setup uses an administrator key to mint a sign-in
link and redeem it, skipping the captcha step entirely. Works today, against any environment.
Downsides: that key ignores every per-user permission rule, so whoever holds it can read and
change anything in that environment — it has to live only in GitHub's secret store, and only
ever point at QA. It's also one more secret to rotate and keep in sync, and when it's missing
CI fails with a confusing error. Most importantly, it takes the tests even further away from
the path a real user walks, so a broken real login can still leave the tests green.

**Do nothing and accept red CI.** No work, but a permanently failing test suite teaches everyone
to ignore failures, which costs more than it saves.

---

## Part 2 — Technical detail

### Exact failure

[`e2e/global-setup.ts`](../../../e2e/global-setup.ts) authenticates with:

```ts
await supabase.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
  options: { captchaToken: 'e2e-bypass' },
});
```

Supabase applies captcha verification to the signup, sign-in and password-reset endpoints, which
includes the password grant used here. With captcha enabled and a real Turnstile secret,
`'e2e-bypass'` fails siteverify, `signInWithPassword` returns an error, and global setup throws
`Auth setup failed: captcha protection: request disallowed`. No `storageState.json` is written,
so every authenticated spec fails.

`.github/workflows/e2e-chromium.yml` and `e2e-full.yml` run against the remote project via the
`SUPABASE_URL` / `SUPABASE_ANON_KEY` repo secrets — today that is the production project
`msmgdvmppqhnzlhdynyt`. No spec logs in through the UI; `global-setup.ts` is the only
captcha-exposed code path in the suite.

### Option A (recommended): Turnstile test keypair in QA

Cloudflare's always-passing test pair:

| | Value |
|---|---|
| Sitekey | `1x00000000000000000000AA` |
| Secret | `1x0000000000000000000000000000000AA` |

This is the same mechanism local development already relies on — see the `[auth.captcha]` block
in `supabase/config.toml`, where the test secret validates the widget's `'dev-bypass'` token.

Steps:

1. Create the QA Supabase project; point the `SUPABASE_URL` / `SUPABASE_ANON_KEY` GitHub secrets
   at it, and re-seed it (`supabase db push --include-seed`) so the test user and content exist.
2. Add a `[remotes.qa]` block to `supabase/config.toml` mirroring `[remotes.prod]`, with
   `[remotes.qa.auth.captcha] enabled = true`, `provider = "turnstile"`, and the test secret
   above. Push with `supabase config push --project-ref <qa-ref>`.
3. Set `EXPO_PUBLIC_TURNSTILE_SITE_KEY` to the test sitekey on the CI build step, so the widget
   renders and exercises the real Cloudflare script path (this is what catches CSP regressions).
4. No change to `e2e/global-setup.ts` — the test secret accepts `'e2e-bypass'`.

Trade-off, stated precisely: QA verifies widget load, CSP, and the token round-trip, but not
secret correctness or rejection of an invalid token. Those remain production-only, unverified by
CI, and are the reason step 2 of the production captcha rollout ends with a manual login.

### Option B (fallback): service-role session minting

Replace the password grant in `global-setup.ts` with:

```ts
const admin = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false } });
const { data } = await admin.auth.admin.generateLink({ type: 'magiclink', email: testEmail });
const { data: session } = await supabase.auth.verifyOtp({
  token_hash: data.properties.hashed_token,
  type: 'magiclink',
});
```

`/auth/v1/verify` is not captcha-gated (captcha covers signup, sign-in and password reset), so
this works headlessly against a captcha-enabled project. Requires a `SUPABASE_SERVICE_ROLE_KEY`
GitHub secret.

Risks: the service-role key bypasses RLS entirely. Acceptable against QA, and GitHub does not
expose secrets to fork PRs, but it must never be a production key. Also widens the gap between
the test sign-in path and the real one.

### Option C: accept red CI

No work. Every authenticated spec fails from the moment production captcha is enabled.

### Related

- `supabase/config.toml` → `[remotes.prod.auth.captcha]` holds the ordered production rollout
  checklist and the "do not enable without the secret" warning.
- `public/_headers` → the CSP entries Turnstile needs; guarded by
  `src/__tests__/cloudflare-config.test.ts`. Missing these was the 2026-08-06 production outage.
  A second, subtler round followed on 2026-08-07: `connect-src` was still missing, which breaks
  **only** the interactive "click to verify" challenge (error 600010) while visitors Cloudflare
  clears silently keep working — so it presented as the captcha failing at random. All three
  directives are now asserted by that test.
- `src/components/ui/TurnstileWidget.tsx` → emits the literal token `'dev-bypass'` when no
  sitekey is configured, which is why an empty sitekey plus a real secret locks users out.
