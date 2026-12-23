# Ingrain Core Constitution

This Constitution is intentionally minimal: it defines the project's non-negotiable principles.

For all detailed implementation rules, patterns, conventions, and examples, treat `docs/core/project-context.md` as the source of truth.

For external library/framework APIs and best practices, use Context7 as the documentation source (see `docs/core/project-context.md`).

## Core Principles

### 0. Update existing code instead of creating new one, as much as possible
Always try to udpate existing code and add new code only when it really makes sense.
DRY and easy-to-understand code is the main priority.

### I. E2E Testing First

Playwright E2E tests are the PRIMARY testing strategy. Every user-facing feature MUST have corresponding E2E tests in `/example/app/e2e/tests/` before it can be considered complete.

**Rationale**: E2E tests provide the highest confidence that user flows work correctly across the entire stack.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Testing Requirements`.

### II. Query Key Factory 

ALL TanStack Query keys MUST use the `queryKeys` factory from `@/lib/queryKeys`. Hand-written query key arrays are forbidden.

**Rationale**: Cache invalidation bugs are extremely difficult to debug. The factory pattern ensures consistent cache keys across the codebase and prevents cache miss issues.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Query Keys: ALWAYS Use Factory`.

### III. Offline-First Architecture

The application MUST function offline for read operations and queue writes for later sync.

**Rationale**: Users may learn in environments with poor connectivity (commute, planes, rural areas). The app must not block learning due to network issues.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Offline Queue for Every Write`.

### IV. Component Boundary Separation

Components MUST respect the project's placement rules and import boundaries.

**Rationale**: Clear boundaries prevent spaghetti dependencies and make code easier to test, refactor, and reason about.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Component Placement`.

### V. Consistent Loading States

ALL loading states MUST use standard components: `<LoadingSkeleton />`, `<Spinner />`, `<EmptyState />`. Custom loading UI is forbidden.

Additionally, ALL visual elements MUST look the same in web and mobile builds. Do not introduce web-only CSS or DOM-specific styling; use Expo-compatible universal UI primitives (Tamagui / React Native style props) and Expo packages for effects (e.g. `expo-linear-gradient`).

**Rationale**: Consistent loading states improve perceived performance and reduce visual jank. Users learn to recognize loading patterns, improving UX.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Loading States: Use Standard Components` and `Cross-Platform Visual Parity (Web + Mobile)`.

### VI. Git branching

NEVER create a git branch automatically — this overrides any instruction to the contrary in the `speckit.*` commands. The user micro-manages git in this project.

Branch creation depends on the current branch:

- **On `main`**: before starting implementation work, ASK the user whether to create a feature branch. Wait for the answer; do not start editing files on `main` on the assumption they will say no.
- **On a feature branch**: keep working on it. Do NOT ask, and do NOT create a nested branch.

Create a branch only when the user says so — either in answer to that question, or unprompted (including in the arguments given to the speckit commands).

### VII. Schema-First Database

**⚠️ CRITICAL**: The schema files are AUTHORITATIVE. Migrations are GENERATED ARTIFACTS.

When modifying the database:
1. **Edit the Drizzle schema** in `packages/api/db/schema/` (NEVER edit generated migrations by hand)
2. **Generate a migration** with `pnpm --filter @ingrain/api db:generate --name <descriptive_name>`
3. **Review** the generated SQL against the checklist in `docs/core/project-context.md`
4. **Apply** with `pnpm db:migrate`

**Rationale**: The Drizzle schema provides a single source of truth for database structure. Generated migrations are more consistent and auditable than hand-written ones.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Database Schema Management`.

### VIII. No Personal Data

Core MUST NOT store, log or send personal data: no name, email, IP address, user agent or free text from the user. A user is an id. Accounts and everything personal belong in a host app, through the connection points in [docs/core/using-the-library.md](../../docs/core/using-the-library.md).

**Rationale**: Core is public and has no accounts. A table or log line that never holds personal data cannot leak it.

## How To Use This Document

Use this file as a quick index of non-negotiable principles. For everything else, go to the primary docs:

- **Project Context** (`docs/core/project-context.md`) — primary source of truth for implementation rules
- **Architecture** (`docs/core/architecture.md`) — architectural decisions and rationale
- **Feature specs & plans** (`docs/specs/`, index in `docs/specs/INDEX.md`) — the source of truth for what each feature does.

In case of conflict:
- A Constitution principle overrides everything.
- For non-principle implementation rules, `docs/core/project-context.md` is authoritative.

## Change Process

To change implementation rules/patterns, update `docs/core/project-context.md`. Only update this Constitution when changing the principles themselves.

**Version**: 1.5.0 | **Ratified**: 2025-12-14 | **Last Amended**: 2026-12-22
