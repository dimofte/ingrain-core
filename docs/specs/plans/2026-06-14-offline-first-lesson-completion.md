# Plan: Offline-First Lesson Completion

**Date:** 2026-06-14
**Branch:** `fix/lesson-unlock-progression`
**Constitution:** Principle III (Offline-First Architecture) — queue writes for later sync.

## Problem

Completing a lesson fires a `complete_lesson` RPC via a TanStack mutation
([useLessonProgress.ts](../../../src/hooks/useLessonProgress.ts)). The mutation has:

- **No `onError` handler** — failures are silently swallowed.
- **No offline queue** — despite the comment in
  [useLessonPlayer.ts](../../../src/components/domain/lesson/useLessonPlayer.ts) claiming
  "offline-first: mutation queued". The `useProgressStore.offlineQueue` scaffold is dead code.
- **No optimistic update** — relies entirely on post-success invalidation/refetch, which cannot
  run while offline.

Result: if the RPC fails or the device is offline, the completion is lost with no feedback and the
UI shows the lesson as not-done — matching the originally reported (intermittent) symptom.

The backend RPC, RLS, read path, and cache-key invalidation are all verified correct (tested via
psql + the app's exact authenticated REST round-trip). So the fix is purely client-side resilience.

## Approach

Use TanStack Query v5's built-in offline mutation support (verified via Context7), leveraging the
existing `PersistQueryClientProvider` + AsyncStorage persister:

1. **Register completion as a default mutation** via `queryClient.setMutationDefaults(mutationKey, …)`
   so a paused/persisted mutation can resume after a reload (the `mutationFn` is not serialized).
2. **Optimistic update** in `onMutate`: advance the cached `courses.structure` so the lesson shows
   complete immediately, even offline. Roll back in `onError`. Reuse `computeCourseStructureStatuses`
   for parity with server display logic (DRY).
3. **Persist paused mutations** — `PersistQueryClientProvider` dehydrates paused mutations by default.
4. **Resume** — call `queryClient.resumePausedMutations()` in the provider's `onSuccess` (after
   restore) and on network reconnect.
5. **Native reconnect detection** — wire `onlineManager` to `@react-native-community/netinfo`
   (web already uses browser online/offline events).

## Changes

- `src/lib/queryKeys.ts` — add `mutations.completeLesson()` key (factory rule).
- `src/lib/api/topics.ts` — export `advanceCourseStructureForCompletion(sections, completedLessonId)`
  (pure; reconstructs raw arrays + reuses `computeCourseStructureStatuses`).
- `src/lib/queryClient.tsx` — `setMutationDefaults` for completion (mutationFn + optimistic
  onMutate + rollback onError + invalidations onSuccess + retry); `resumePausedMutations()` on
  restore; `onlineManager`/NetInfo wiring.
- `src/hooks/useLessonProgress.ts` — `useCompleteLesson` becomes
  `useMutation({ mutationKey: queryKeys.mutations.completeLesson() })`; keep call shape.
- `src/components/domain/lesson/useLessonPlayer.ts` — fix the misleading comment.
- Remove dead `useProgressStore` offline scaffold (or leave; decide during impl).

## Tests

- **Unit (Jest):** `advanceCourseStructureForCompletion` — advance within topic, across topic,
  across section, and course-complete (last lesson).
- **E2E (Playwright):** completion still works online (regression); offline completion shows
  optimistic state and persists across reconnect (`context.setOffline`).
- `pnpm tsc`, `pnpm lint`, existing E2E suite green.
