# Offline sync hardening — design

Date: 2026-12-02 · Branch: `offline-hardening` · Size: small change ·
Issue: [dimofte/eql-ui#127](https://github.com/dimofte/eql-ui/issues/127)

## Intent

Offline writes (lesson completions, quest actions) must not be lost when the app is
killed and reopened later, and must reach the server once, in the order the user made
them. Today four gaps break this (Constitution Principle III, offline-first).

## Gaps and decisions

| # | Gap today | Decision |
|---|---|---|
| 1 | The persister writes at most every 3s (`throttleTime: 3000`). A kill inside that window loses the last action and its optimistic data. | Save the cache **immediately** when a mutation is queued or paused (after its `onMutate` has updated the cache), and when the app goes to the background (`AppState` → `background`/`inactive`; on web this maps to `visibilitychange`). Query-only changes keep the 3s throttle. |
| 2 | Persister `maxAge` defaults to 24h; an older cache is dropped with its queued mutations. | `maxAge: 72h` in `persistOptions`, and `gcTime: 72h` on queries so restored data is not collected first. |
| 3 | Only *paused* mutations are persisted. A mutation in flight or in retry back-off at kill time is lost. | Persist every **pending** mutation that has a registered default (`mutationKey[0] === 'mutations'`). On restore, resume them like paused ones. Re-sending may duplicate a request that already reached the server, so non-idempotent endpoints get an idempotency key (below). |
| 4 | Mutations have no `scope`, so on resume they run in parallel, in no order. | One shared scope (`{ id: 'offline-sync' }`) on all 8 keyed mutation defaults (completion + 7 quest actions). All offline writes go out strictly in order, one at a time, online too. |

## Idempotency key (for gap 3)

**Approach chosen: A — `request_keys` table, checked inside the action's transaction.**

Alternatives considered:
- B — key column on `user_activities`: not every action writes an activity row
  (`undo-rep`, `pause`, …), and the activity log should not do two jobs. Rejected.
- C — generic Fastify hook that stores responses by key: runs outside the action's
  transaction, so concurrent duplicates race without extra locking. More work, no gain
  for our routes. Rejected.

How A works:
- **Client:** `useQuestMutation` adds `requestId` (UUID, `expo-crypto`) to the variables,
  so the key is persisted with the queued mutation and survives a restart. The `action()`
  factory sends it as the `Idempotency-Key` header.
- **Server route:** the `ACTIONS` loop reads and validates the header (optional; a UUID
  when present) and calls `perUser(db, userId, key, (tx) => run(tx, userId, questId))`.
  `perUser` moves from the service functions up to the route; each service function
  takes `tx` instead of `db`. No logic changes inside them.
- **`perUser`:** with a key, `INSERT … ON CONFLICT DO NOTHING` into
  `request_keys (user_id, key, created_at)`, PK `(user_id, key)`. If no row was inserted,
  return without running the action (route still answers 204). Same transaction as the
  action, so a failed action rolls its key back and can be retried. In the same
  transaction, delete that user's keys older than 7 days (longer than the 72h `maxAge`).
- **CORS:** add `idempotency-key` to `allowedHeaders` in `server/src/app.ts`.
- **Lesson completion** is already idempotent server-side (a replay writes nothing), so
  it gets no key.
- New mutations that reuse `useQuestMutation` / `action()` / the `ACTIONS` loop get this
  with no extra code.

## Goals / non-goals

- Goals: no silent loss of a queued write across kill + reopen within 72h; exactly-once
  effect for quest actions; in-order delivery.
- Non-goals: native `isInternetReachable` (Wi-Fi without internet) detection; any UI for
  the sync queue; idempotency for non-quest endpoints (feedback, mistakes).
- Anti-goal: a duplicate rep or a wrongly completed quest after a re-send.

## Tests (builder's call on exact shape)

- Server: replay with the same key is a no-op; a different key runs; a failed action does
  not consume its key; keys older than 7 days are pruned; header absent still works.
- Client: pending (not only paused) keyed mutations are dehydrated; a queued mutation is
  saved without waiting for the throttle; the keyed defaults share one scope; quest
  mutations carry `requestId` and send the header.

## Left to the builder

- How to trigger the immediate save (e.g. a second unthrottled persister on the same
  key, or `persistQueryClientSave`), and how restored pending-but-not-paused mutations are
  resumed (e.g. `continue()` on them, scope ordering preserved).
- Migration via the project's schema-first Drizzle flow.
