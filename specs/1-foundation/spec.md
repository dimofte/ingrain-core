# Feature Specification: Project Foundation & Infrastructure

**Feature Branch**: `1-foundation`
**Created**: 2025-12-14
**Status**: Ready
**Source**: Migrated from BMAD Epic 1

## User Scenarios & Testing

### User Story 1 - Initialize Project (Priority: P1)

As a developer, I want to set up the project with create-expo-stack template, so that I have a working foundation with Expo Router, Tamagui, and Supabase pre-configured.

**Why this priority**: Foundation blocks all other development.

**Independent Test**: Run `npm run dev` and verify app loads on web and native simulators.

**Acceptance Scenarios**:

1. **Given** a new project needs to be created, **When** I run create-expo-stack with flags, **Then** TypeScript config exists, Expo Router works, Tamagui is integrated, Supabase client is initialized
2. **Given** the project is initialized, **When** I start dev server, **Then** hot reload works on both web and native

---

### User Story 2 - Configure Tamagui Theme (Priority: P1)

As a developer, I want to configure Tamagui with the Sunset Coral theme, so that I can build consistent branded interfaces.

**Why this priority**: UI components depend on theme tokens.

**Independent Test**: Render a Button component and verify it uses Sunset Coral colors.

**Acceptance Scenarios**:

1. **Given** Expo project is initialized, **When** I configure theme tokens, **Then** TamaguiProvider wraps app root, Sunset Coral tokens defined, dark mode is default
2. **Given** theme is configured, **When** I create UI components, **Then** Button, Card, Input, LoadingSkeleton, Spinner, EmptyState render correctly on web/native

---

### User Story 3 - Set Up Data Layer (Priority: P1)

As a developer, I want to configure Supabase client and TanStack Query with offline persistence, so that I have robust data layer with caching.

**Why this priority**: All data fetching depends on this layer.

**Independent Test**: Execute a test query against Supabase and verify it returns data.

**Acceptance Scenarios**:

1. **Given** project structure exists, **When** I set up data layer, **Then** Supabase client initialized in `lib/supabase.ts`, TanStack Query configured with AsyncStorage persist, query key factory exists in `lib/queryKeys.ts`
2. **Given** data layer exists, **When** I create Zustand stores, **Then** useAuthStore, useProgressStore, useSettingsStore are created with appropriate middleware

---

### User Story 4 - Create Core Database Schema (Priority: P1)

As a developer, I want to define the core database schema in Supabase, so that all necessary tables exist.

**Why this priority**: Application data storage requires schema.

**Independent Test**: Run migration and verify tables exist via Supabase dashboard.

**Acceptance Scenarios**:

1. **Given** Supabase is connected, **When** I create migration, **Then** users, courses, sections, lessons, screens tables exist with proper relationships
2. **Given** schema exists, **When** I enable RLS, **Then** all tables have Row Level Security policies

---

### User Story 5 - Set Up Routing (Priority: P2)

As a developer, I want to implement routing using Expo Router with auth guards, so that navigation works with proper authentication flow.

**Why this priority**: User flows depend on routing.

**Independent Test**: Navigate between routes and verify auth guards redirect appropriately.

**Acceptance Scenarios**:

1. **Given** Tamagui and Zustand configured, **When** I configure Expo Router, **Then** file-based routing works, route groups exist for (auth) and (tabs), auth guard redirects work
2. **Given** routing is configured, **When** user is not authenticated, **Then** they are redirected to login

---

### User Story 6 - Configure PWA (Priority: P2)

As a developer, I want to set up PWA capabilities and hosting, so that users can install the app and access offline.

**Why this priority**: Web distribution requires PWA.

**Independent Test**: Run Lighthouse PWA audit and verify installability.

**Acceptance Scenarios**:

1. **Given** web build works, **When** I configure PWA, **Then** manifest.json exists with Sunset Coral theme, service worker registered, icons configured
2. **Given** PWA configured, **When** user visits on mobile browser, **Then** "Add to Home Screen" prompt works

---

### User Story 7 - Set Up CI/CD (Priority: P2)

As a developer, I want to configure CI/CD with GitHub Actions and Playwright E2E testing, so that deployments are reliable.

**Why this priority**: Quality gates before merge.

**Independent Test**: Push to branch and verify CI pipeline runs successfully.

**Acceptance Scenarios**:

1. **Given** project is functional locally, **When** I set up CI/CD, **Then** ci.yml runs lint/type-check/tests, e2e.yml runs Playwright tests, preview deployments created for PRs
2. **Given** CI/CD configured, **When** tests fail, **Then** merge is blocked

---

### User Story 8 - Add i18n Plumbing (Priority: P3)

As a developer, I want to add lightweight i18n support with English baseline, so that app is translation-ready.

**Why this priority**: Future localization preparation.

**Independent Test**: Verify UI strings load from translation file.

**Acceptance Scenarios**:

1. **Given** app has routing, **When** i18n is set up, **Then** i18n provider initialized, default locale is `en`, translation resource file exists
2. **Given** i18n configured, **When** I use t() function, **Then** UI chrome strings retrieved correctly

---

### Edge Cases

- What happens when Supabase connection fails? Show offline mode gracefully.
- What happens when PWA service worker fails to register? App still functions.

## Requirements

### Functional Requirements

- **FR-001**: System MUST initialize with Expo Router, Tamagui, and Supabase pre-configured
- **FR-002**: System MUST use Sunset Coral theme tokens consistently
- **FR-003**: System MUST persist TanStack Query cache to AsyncStorage
- **FR-004**: System MUST use query key factory pattern for all queries
- **FR-005**: System MUST implement Zustand stores with selective Immer middleware
- **FR-006**: Database MUST use snake_case naming convention
- **FR-007**: All tables MUST have Row Level Security policies
- **FR-008**: System MUST support PWA installation and offline access
- **FR-009**: CI/CD MUST run lint, type-check, and E2E tests on PRs
- **FR-010**: All interactive elements MUST have data-testid attributes

### Key Entities

- **User**: Account with profile data, notification preferences
- **Course**: Top-level learning container with sections
- **Section**: Group of lessons within a course
- **Lesson**: Individual learning unit with screens
- **Screen**: Content screen with JSONB content column

## Success Criteria

### Measurable Outcomes

- **SC-001**: Development server starts in under 10 seconds
- **SC-002**: Hot reload reflects changes in under 2 seconds
- **SC-003**: CI pipeline completes in under 5 minutes
- **SC-004**: PWA Lighthouse score is 90+
- **SC-005**: All standard UI components render correctly on web and iOS simulator
