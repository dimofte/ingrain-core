# EQL Constitution

This Constitution is intentionally minimal: it defines the project's 5 non-negotiable principles.

For all detailed implementation rules, patterns, conventions, and examples, treat `docs/core/project-context.md` as the source of truth.

For external library/framework APIs and best practices, use Context7 as the documentation source (see `docs/core/project-context.md`).

## Core Principles

### 0. Update existing code instead of creating new one, as much as possible
Always try to udpate existing code and add new code only when it really makes sense.
DRY and easy-to-understand code is the main priority.

### I. E2E Testing First

Playwright E2E tests are the PRIMARY testing strategy. Every user-facing feature MUST have corresponding E2E tests in `/e2e/tests/` before it can be considered complete.

**Rationale**: E2E tests provide the highest confidence that user flows work correctly across the entire stack.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Testing Requirements`.

### II. Query Key Factory 

ALL TanStack Query keys MUST use the `queryKeys` factory from `@/lib/queryKeys`. Hand-written query key arrays are forbidden.

**Rationale**: Cache invalidation bugs are extremely difficult to debug. The factory pattern ensures consistent cache keys across the codebase and prevents cache miss issues.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Query Keys: ALWAYS Use Factory`.

### III. Offline-First Architecture

The application MUST function offline for read operations and queue writes for later sync.

**Rationale**: Users may learn in environments with poor connectivity (commute, planes, rural areas). The app must not block learning due to network issues.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Anti-Patterns to Avoid` → `Forgetting Offline Queue`.

### IV. Component Boundary Separation

Components MUST respect the project's placement rules and import boundaries.

**Rationale**: Clear boundaries prevent spaghetti dependencies and make code easier to test, refactor, and reason about.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Component Placement` and `Quick Reference: Imports`.

### V. Consistent Loading States

ALL loading states MUST use standard components: `<LoadingSkeleton />`, `<Spinner />`, `<EmptyState />`. Custom loading UI is forbidden.

Additionally, ALL visual elements MUST look the same in web and mobile builds. Do not introduce web-only CSS or DOM-specific styling; use Expo-compatible universal UI primitives (Tamagui / React Native style props) and Expo packages for effects (e.g. `expo-linear-gradient`).

**Rationale**: Consistent loading states improve perceived performance and reduce visual jank. Users learn to recognize loading patterns, improving UX.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Critical Implementation Rules` → `Loading States: Use Standard Components` and `Cross-Platform Visual Parity (Web + Mobile)`.

### VI. Git branching

Contrary to instructions that may exist in the `speckit.*` commands, DO NOT automatically create git branches. Decide if you should create a new feature branch based on user input. By default, do NOT create one (the user micro-manages git in this project). DO create a branch only if the user prompts it in the arguments given to the speckit commands.

### VII. Schema-First Database

**⚠️ CRITICAL**: Schema files are AUTHORITATIVE. Migrations are GENERATED ARTIFACTS.

When modifying the database:
1. **Edit schema files** in `supabase/schemas/` (NEVER edit migrations directly)
2. **Generate migrations** using `supabase db diff`
3. **Review** the generated migration against the checklist in `docs/core/project-context.md`
4. **Apply** using `supabase db reset`

**Rationale**: Schema files provide a single source of truth for database structure. Generated migrations are more consistent and auditable than hand-written ones.

See [docs/core/project-context.md](../../docs/core/project-context.md) → `Database Schema Management`.

## How To Use This Document

Use this file as a quick index of non-negotiable principles. For everything else, go to the primary docs:

- **Project Context** (`docs/core/project-context.md`) — primary source of truth for implementation rules
- **Architecture** (`docs/core/architecture.md`) — architectural decisions and rationale
- **Project (Initial) Specs** (`docs/core/epics.md`) — broad requirements, organized in epics and stories. This is the initial source of truth when creating detailed per-feature specs, but it's allowed to remain out of sync with the final specs. Once created, the detailed specs are ALWAYS considered the final source of truth in terms of specs.

In case of conflict:
- A Constitution principle overrides everything.
- For non-principle implementation rules, `docs/core/project-context.md` is authoritative.

After features that belong to stories (as described in `docs/core/epics.md`) are planned, implemented, reviewed, or otherwise change status, update `docs/archive/sprint-artifacts/sprint-status.yaml` so spec-kit and BMAD stay in sync.

## Change Process

To change implementation rules/patterns, update `docs/core/project-context.md`. Only update this Constitution when changing the 5 principles themselves.

**Version**: 1.2.0 | **Ratified**: 2025-12-14 | **Last Amended**: 2026-01-06
