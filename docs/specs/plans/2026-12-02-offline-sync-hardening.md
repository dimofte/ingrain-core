# Offline Sync Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Queued offline writes survive kill + reopen (≤ 72h), reach the server in order, and quest actions take effect exactly once.

**Architecture:** Server: a `request_keys` table checked inside the per-user transaction that every quest action already runs in; `perUser` moves from the service functions to the shared route loop. Client: a `queryPersistence` module owns persist options, immediate saves and restore-time resume; all 8 keyed mutation defaults share one serial scope; quest mutations carry a `requestId`.

**Tech Stack:** Fastify, Drizzle (schema-first), Vitest · TanStack Query v5.90 persist client, AsyncStorage, Jest.

**Spec:** [`2026-12-02-offline-sync-hardening-design.md`](2026-12-02-offline-sync-hardening-design.md)

## Global Constraints

- Persister `maxAge` and query `gcTime`: 72h (`1000 * 60 * 60 * 72`).
- Request keys kept 7 days; header `Idempotency-Key`, optional, UUID when present (else 400).
- Mutation scope id: `'offline-sync'`; persisted mutations: `status === 'pending'` and `mutationKey[0] === 'mutations'`.
- Lesson completion gets no key (already idempotent server-side).
- Migration via `drizzle-kit generate --name request_keys`; never hand-edit generated SQL.

## Review Focus

- Same key replayed after the first request succeeded → 204, no second rep, no second activity row.
- Same key on a request that failed (e.g. 409 `QUEST_NOT_ACTIVE`) → a retry with that key runs again.
- Same key used by two different users → independent (PK is `(user_id, key)`).
- Restored mutations that were in flight (not paused) at kill → resumed, still in queue order.
- Header absent (older client) → action runs as before.

---

### Task 1: Server — `request_keys` + idempotent quest actions

**Files:**
- Modify: `packages/api/db/schema/users.ts` (new `requestKeys` table), generated migration in `packages/api/db/migrations/`
- Modify: `packages/api/src/quests/service.ts` (service fns take `tx: Tx`; export `perUser`)
- Modify: `packages/api/src/quests/routes.ts` (header parse, `perUser` call), `packages/api/src/app.ts` (CORS `idempotency-key`)
- Test: `packages/api/test/quests.test.ts`

**Interfaces:**
- Produces: `requestKeys` table `request_keys(user_id uuid FK users cascade, key uuid, created_at timestamptz default now())`, PK `(user_id, key)`.
- Produces: `perUser(db: Db, userId: string, requestKey: string | null, fn: (tx: Tx) => Promise<void>): Promise<void>` — locks user; with a key, prunes the user's keys older than 7 days, then `INSERT … ON CONFLICT DO NOTHING RETURNING`; no row → return without `fn`.
- Produces: header `Idempotency-Key` on `POST /v1/me/quests/:questId/:action`.

- [ ] Write failing tests in `quests.test.ts` (`describe('idempotency key')`): replay `log-rep` with the same key → both 204, `progress_reps` 1, one `quest_logged` activity; different keys → 2 reps; key reused after a 409 (`log-rep` on a non-active quest, then `add`, then `log-rep` with the same key) → rep counted; same key by two users → both count; key row older than 7 days is deleted on the user's next keyed action; non-UUID header → 400.
- [ ] Run `pnpm --filter @ingrain/api test quests` → new tests FAIL.
- [ ] Add schema, generate migration, apply (`db:migrate`), refactor service + route, add CORS header.
- [ ] Run the full server suite → PASS; typecheck.
- [ ] Commit.

### Task 2: Client — requestId, serial scope, persistence

**Files:**
- Create: `src/lib/queryPersistence.ts`
- Modify: `src/lib/queryClient.tsx`, `src/lib/api/quests.ts`, `src/hooks/useQuests.ts`
- Test: `src/lib/__tests__/queryPersistence.test.ts`, `src/lib/__tests__/queryClient.questMutations.test.ts`

**Interfaces:**
- Produces (`queryPersistence.ts`): `PERSIST_MAX_AGE: number`; `shouldPersistMutation(m: Mutation): boolean`; `persistOptions` (persister, buster `'api-v1'`, `maxAge`, `dehydrateOptions`); `saveNow(client): Promise<void>` (unthrottled persister, same storage key); `watchForImmediateSave(client): () => void` (saves on mutation `pending`/`pause` updates of persisted mutations and on `AppState` leaving `active`); `resumeQueuedMutations(client): Promise<void>` (`continue()` every pending mutation; scope ordering is enforced by `MutationCache.canRun`).
- Produces (`queryClient.tsx`): `OFFLINE_SYNC_SCOPE = { id: 'offline-sync' }` on all 8 defaults; `QuestVars` gains `requestId: string`.
- Produces (`quests.ts`): action fns `(userId, questId, requestId?) => Promise<void>` sending `Idempotency-Key`; `apiFetch` accepts `headers`.
- Produces (`useQuests.ts`): hooks keep `mutate({ userId, questId })`; the wrapper adds `requestId` (`expo-crypto` `randomUUID`).

- [ ] Write failing tests: `shouldPersistMutation` true for pending keyed (paused or not), false for success/unkeyed; `PERSIST_MAX_AGE` is 72h and query `gcTime` matches; `saveNow` writes a queued mutation to AsyncStorage immediately; `resumeQueuedMutations` on two restored pending mutations in one scope runs them in order (second starts after first resolves); every keyed default has scope `offline-sync`; quest `mutationFn` passes `requestId` to the API.
- [ ] Run `pnpm jest src/lib/__tests__` → FAIL.
- [ ] Implement; wire `AppQueryProvider` (`persistOptions`, `onSuccess` → `resumeQueuedMutations`, effect → `watchForImmediateSave`).
- [ ] Run full jest + `tsc --noEmit` + lint → PASS.
- [ ] Add this plan's row to `docs/specs/INDEX.md`; commit.
