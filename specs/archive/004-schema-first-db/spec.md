# Feature Specification: Schema-First Database Workflow

**Feature Directory**: `specs/004-schema-first-db`
**Feature Branch**: `004-schema-first-db`
**Created**: 2026-01-05
**Status**: Draft
**Input**: User description: "Move to schema-as-authoritative database management instead of migrations-as-authoritative"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Agent Follows Schema-First Workflow (Priority: P1)

An AI agent needs to add a new database table or modify an existing schema. The agent consults project documentation, finds clear instructions to edit schema files first (not migrations), makes the schema changes, then generates migrations using the CLI tool.

**Why this priority**: This is the core workflow change. Without clear documentation, agents will continue creating migrations directly, defeating the purpose of schema-first design.

**Independent Test**: Verify by asking an agent to add a new table - it should edit schema files first and generate migrations second.

**Acceptance Scenarios**:

1. **Given** an agent reads `docs/project-context.md`, **When** it needs to modify the database, **Then** it finds explicit instructions to edit schema files before generating migrations
2. **Given** an agent reads `constitution.md`, **When** it looks for database principles, **Then** it finds a non-negotiable principle about schema-first workflow
3. **Given** an agent needs to add a column, **When** it follows the documented process, **Then** it modifies the appropriate schema file, runs `supabase db diff`, and reviews the generated migration
4. **Given** an agent is working in the `supabase/` directory, **When** it reads `supabase/CLAUDE.md` or `supabase/AGENTS.md`, **Then** it finds a short summary pointing to the schema-first workflow

---

### User Story 2 - Developer Reviews Generated Migrations (Priority: P1)

A developer (human or agent) generates a new migration using `supabase db diff`. They review the migration carefully, checking for known CLI issues (missing auth triggers, incorrect column ordering, etc.) before applying it.

**Why this priority**: Without proper review, known CLI bugs can corrupt the database state. This is equally critical to the schema-first workflow.

**Independent Test**: Generate a migration and verify the reviewer knows what to check for based on documented caveats.

**Acceptance Scenarios**:

1. **Given** a migration is generated, **When** a reviewer consults documentation, **Then** they find a checklist of known CLI caveats to verify against
2. **Given** the migration touches auth triggers or realtime publications, **When** the reviewer checks, **Then** they manually verify these are included (known CLI blind spot)
3. **Given** the migration modifies RLS policies, **When** the reviewer checks, **Then** they verify ALTER POLICY statements are correct (known CLI limitation)

---

### User Story 3 - Schema Files Organized by Entity Type (Priority: P2)

Schema files are organized into logical groupings (by entity type: extensions, tables, indexes, functions, RLS policies, auth triggers) so agents and developers can easily find and modify relevant parts without scrolling through a monolithic file.

**Why this priority**: Organization improves maintainability but isn't blocking for the core workflow to function.

**Independent Test**: Navigate to schema directory and verify files are logically organized and discoverable.

**Acceptance Scenarios**:

1. **Given** a developer needs to modify user-related tables, **When** they look in the schema directory, **Then** they find a clearly named file containing user-related schemas
2. **Given** schema files have interdependencies, **When** files are loaded in lexicographic order, **Then** dependencies resolve correctly (foreign keys exist before references)

---

### User Story 4 - Schema Verification via Dual-Method Check (Priority: P2)

The schema is generated using one method (e.g., extracting from migrations) and verified using another method (e.g., `supabase db dump`) to ensure correctness.

**Why this priority**: Verification catches errors in initial schema generation but is a one-time setup task.

**Independent Test**: Run both generation methods and compare outputs for consistency.

**Acceptance Scenarios**:

1. **Given** schema files exist, **When** migrations are applied to a fresh database, **Then** the resulting state matches the intended schema
2. **Given** schema files exist, **When** `supabase db dump` is run against local database, **Then** output is semantically equivalent to schema files

---

### Edge Cases

- What happens when CLI generates incorrect migration due to known bug? → Reviewer catches via documented caveats, manually corrects migration
- How to handle auth triggers and realtime publications that CLI misses? → Document as "must be managed via versioned migrations, not schema files"
- What if schema files have circular dependencies? → Naming convention ensures lexicographic order resolves dependencies
- What if generated migration has destructive changes (DROP)? → Reviewer sees warning in documentation to scrutinize any DROP statements

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Documentation MUST be added to `docs/project-context.md` under a new "Database Schema Management" section explaining the schema-first workflow
- **FR-002**: A new Constitution principle MUST be added to `.specify/memory/constitution.md` establishing schema-first as a non-negotiable rule (prominently placed, with clear warning language)
- **FR-003**: Documentation MUST include a complete list of known Supabase CLI caveats affecting migration generation
- **FR-004**: Documentation MUST specify which database entities cannot be managed via schema files (auth triggers, realtime publications, ALTER POLICY, custom domains)
- **FR-005**: Schema files MUST be created in `supabase/schemas/` directory, organized into logically named files
- **FR-006**: Documentation MUST include step-by-step workflow for: (a) modifying schema, (b) generating migration, (c) reviewing migration
- **FR-007**: Documentation MUST include a migration review checklist covering known CLI blind spots
- **FR-008**: Initial schema files MUST be generated from existing migrations and verified against database dump
- **FR-011**: Existing 8 migrations MUST be consolidated into a single baseline migration that matches the schema files
- **FR-009**: A short summary of schema-first workflow MUST be added to `supabase/CLAUDE.md` for agent discoverability within the supabase directory
- **FR-010**: A short summary of schema-first workflow MUST be added to `supabase/AGENTS.md` for agent discoverability within the supabase directory

### Key Entities

- **Schema Files**: Authoritative SQL files in `supabase/schemas/` defining the desired database state (tables, functions, RLS policies, triggers); organized by domain
- **Migration Files**: Generated artifacts in `supabase/migrations/` representing incremental changes; treated as "builds" not source of truth
- **Caveat Documentation**: Reference section listing known CLI limitations with workarounds
- **Review Checklist**: Actionable checklist for verifying generated migrations

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Agents consulting project documentation can find database workflow instructions within 1 document read (either `project-context.md` or `constitution.md`)
- **SC-002**: 100% of known Supabase CLI caveats (auth triggers, realtime publications, ALTER POLICY, custom domains, view ownership) are documented with workarounds
- **SC-003**: Schema files cover all existing tables and functions currently defined in migrations
- **SC-004**: Any agent asked to modify the database follows schema-first workflow (verifiable via code review)
- **SC-005**: Migration review catches CLI-generated errors before they reach production (measured by zero production schema drift incidents)

## Assumptions

- The project uses Supabase CLI for local development and migration management
- Agents have read access to `docs/project-context.md` and `.specify/memory/constitution.md` before performing database work
- The existing 8 migration files will be consolidated into a single baseline migration during implementation
- Schema files will be managed in version control alongside migrations
- Developers and agents have sufficient SQL knowledge to review generated migrations

## Out of Scope

- Automated testing of schema-migration consistency (future enhancement)
- CI/CD pipeline modifications for schema validation
- Migration rollback automation
- Remote database synchronization workflows

## Clarifications

### Session 2026-01-05

- Q: What happens to existing 8 migrations once schema files are created? → A: Consolidate into single baseline migration; start fresh
- Q: Where should database functions/RPCs live? → A: In schema files alongside tables (e.g., `schemas/03-functions.sql`)
- Q: Should seed.sql follow schema-first pattern? → A: No, keep separate; seed data is data, not schema
- Q: How to verify workflow compliance? → A: Code review + prominent documentation emphasis; no automated checks for now

## Known CLI Caveats (Research Summary)

Based on research of Supabase CLI issues and documentation, these limitations affect migration generation:

1. **Auth Triggers & Realtime Publications**: `db diff` misses these entirely - must manage via versioned migrations
2. **Schema Privileges**: Diffed separately per schema, may be incomplete
3. **Custom Domains**: Not captured by diff tools (migra, pg-diff, pgadmin)
4. **ALTER POLICY Statements**: Not captured by diff
5. **View Issues**: Doesn't track ownership, grants, security invoker, materialized views
6. **Column Privileges**: Not captured
7. **Comments**: Not captured
8. **Partitions**: Not captured
9. **Maximum Call Stack Errors**: Can occur with complex schemas (workaround: `--use-pg-schema` flag)
10. **Direction/Reversal Issues**: Can generate statements that revert local changes when diffing against remote

**Sources**:
- [Supabase Declarative Schema Docs](https://supabase.com/docs/guides/getting-started/ai-prompts/declarative-database-schema)
- [GitHub Issue #3974 - Missing auth triggers, realtime, privileges](https://github.com/supabase/cli/issues/3974)
- [GitHub Issue #3264 - Custom domains not handled](https://github.com/supabase/cli/issues/3264)
- [GitHub Issue #4623 - Max call stack error](https://github.com/supabase/cli/issues/4623)
