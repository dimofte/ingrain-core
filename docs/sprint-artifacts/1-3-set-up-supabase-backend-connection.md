---
id: "1-3-set-up-supabase-backend-connection"
title: "Set Up Data Layer (Supabase + TanStack Query)"
status: "done"
epic: "epic-1"
story_key: "1-3-set-up-supabase-backend-connection"
---

## Story
As a developer, I want to configure Supabase client and TanStack Query with offline persistence, so that I have a robust data layer with caching and offline support.

## Acceptance Criteria
- [x] Supabase client is properly initialized in `lib/supabase.ts` using environment variables
- [x] TanStack Query is configured with `AsyncStorage` persistence in `lib/queryClient.ts`
- [x] Query key factory is implemented in `lib/queryKeys.ts` following architectural standards
- [x] Environment variables (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are configured
- [x] Database connection is verified with a simple test query (health check)
- [x] Zustand stores are created and accessible: `useAuthStore` (Session), `useProgressStore` (Lesson progress), `useSettingsStore` (Theme/Notifications)
- [x] `useProgressStore` and `useSettingsStore` use Immer middleware for nested updates
- [x] `useAuthStore` uses simple updates (no Immer)
- [x] Application compiles and runs without errors on Web and Native

## Tasks/Subtasks
- [x] **Dependencies & Environment**
    - [x] Install `@supabase/supabase-js`
    - [x] Install `@tanstack/react-query` and related packages (`@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister`)
    - [x] Install `@react-native-async-storage/async-storage`
    - [x] Create `.env` and `.env.example` with Supabase keys
- [x] **Supabase Configuration**
    - [x] Create `lib/supabase.ts`
    - [x] Configure Supabase client with `AsyncStorage` for session persistence
- [x] **React Query Configuration**
    - [x] Create `lib/queryClient.ts`
    - [x] Configure `QueryClient` with global defaults (`staleTime: Infinity` for static content)
    - [x] Configure `AsyncStoragePersister`
    - [x] Export `PersistQueryClientProvider` setup
- [x] **Query Keys Factory**
    - [x] Create `lib/queryKeys.ts`
    - [x] Implement factory object for `lessons` and `user` keys
- [x] **Zustand Stores**
    - [x] Create `stores/useAuthStore.ts` (Session, Profile) - *No Immer*
    - [x] Create `stores/useProgressStore.ts` (Optimistic updates) - *With Immer*
    - [x] Create `stores/useSettingsStore.ts` (Theme, Notifications) - *With Immer & Persistence*
- [x] **Integration & Verification**
    - [x] Add `QueryClientProvider` to `app/_layout.tsx` (if not already present/mocked)
    - [x] Create unit tests for `queryKeys` generator
    - [x] Create basic smoke test for Supabase connection (can be a script or test)

## Developer Context
### Architecture Compliance
- **Data Layer:** Follow the "Offline Sync Strategy" defined in `architecture.md`. Use TanStack Query + AsyncStorage.
- **State Management:** Use Zustand. Split stores by domain. Use Immer *selectively* (only for complex nested state).
- **Naming:**
    - Stores: `use{Feature}Store`
    - Files: `camelCase` (e.g., `queryKeys.ts`, `supabase.ts`)
- **Query Keys:** MUST use the factory pattern in `lib/queryKeys.ts`. Do not use hardcoded string arrays in components.

### Technical Requirements
- **Supabase:** Use `EXPO_PUBLIC_` prefix for env vars to ensure they are available in the Expo client.
- **Persistence:** Ensure `AsyncStorage` is correctly linked and working.
- **React Query:** `staleTime: Infinity` is critical for lesson content to prevent unnecessary network requests and enable offline viewing of cached content.
- **Content Refresh:** Implement a "Manual Refresh" strategy (Option 2). Add a button/mechanism (under Settings) to invalidate queries and fetch fresh content, supporting development and content updates without losing offline benefits.

### Library/Framework Requirements
- `zustand`: v4.x (Downgrade to 4.5.5 if v5 causes issues with Expo/Metro - *Note: Project already using 4.5.5*)
- `@tanstack/react-query`: v5.x
- `immer`: v10.x

## Development Guidelines
1.  **Environment Variables:** Do not commit `.env`. Ensure `.env.example` is up to date.
2.  **Testing:** Add unit tests for `queryKeys.ts` to ensure stability of cache keys.
3.  **Type Safety:** Proper TypeScript typing for all Stores and Query results.

## Dev Agent Record
- **2025-12-07:** Story created via `create-story` workflow.
- **2025-12-07:** Implemented Core Data Layer.
    - Configured Supabase client with AsyncStorage.
    - Set up TanStack Query with `staleTime: Infinity` for offline-first architecture.
    - Renamed `lib/queryClient.ts` to `.tsx` to export `AppQueryProvider` component correctly.
    - Added `resetContentCache` utility for "Manual Refresh" strategy (Story update).
    - Implemented `queryKeys` factory.
    - Updated `useProgressStore` and `useSettingsStore` to use Immer and Persistence.
    - Integrated providers in `_layout.tsx`.
    - Added unit tests for `queryKeys`.
    - Verified Integration with passing tests.

## File List
- `package.json`
- `.env`
- `.env.example`
- `lib/supabase.ts`
- `lib/queryClient.tsx`
- `lib/queryKeys.ts`
- `stores/useAuthStore.ts`
- `stores/useProgressStore.ts`
- `stores/useSettingsStore.ts`
- `app/_layout.tsx`
- `__tests__/lib/queryKeys.test.ts`

## Change Log
- 2025-12-07: Story file created.
