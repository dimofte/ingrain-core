# docs/ — Index

Map of the `docs/` folder. Start here to find a document. Documented two levels deep: top-level folders and their immediate contents; deeper subfolders are named but their contents are not enumerated here (specs are detailed in [specs/INDEX.md](specs/INDEX.md)).

> **Maintenance:** This index is **mandatory to keep current**. Whenever the structure of `docs/` changes (add / move / rename / remove a file or subfolder), update this file in the same change. Structural changes under `docs/specs/` go in [specs/INDEX.md](specs/INDEX.md) instead.

---

## Top level

| Path | What it is |
|------|------------|
| [INDEX.md](INDEX.md) | This index. |
| [core/](#core) | Canonical, authoritative product / architecture / process docs. |
| [data/](#data) | Data model & database schema documentation. |
| [design/](#design) | UX and visual design documentation. |
| [specs/](#specs) | Per-feature specifications & implementation plans. |
| [prompts/](#prompts) | Reusable prompt templates for agent workflows. |
| [ops/](#ops) | Operations runbooks: production setup and releases. |
| [qa/](#qa) | QA tooling: the `qa_mode` flag, admin progress scripts, and internals. |
| [var/](#var) | Miscellaneous / scratch notes. |
| [archive/](#archive) | Superseded and point-in-time documents (historical). |

---

## core/

The authoritative source-of-truth docs. See the documentation priority in `AGENTS.md`.

- **[core/project-context.md](core/project-context.md)** — Critical implementation rules, patterns, and anti-patterns. Authoritative for day-to-day coding.
- **[core/architecture.md](core/architecture.md)** — Tech stack, architectural decisions, system boundaries, and rationale.
- **[core/PRD.md](core/PRD.md)** — Product Requirements Document (vision, scope, success criteria, NFRs).
- **[core/epics.md](core/epics.md)** — Epic & story breakdown; initial requirements (per-feature specs may override).
- **[core/content-structure.md](core/content-structure.md)** — How learning content (courses → sections → topics → lessons → screens) is structured.

## data/

- **[data/data.md](data/data.md)** — Data requirements: what the app must persist, organized by feature.
- **[data/db.md](data/db.md)** — Authoritative database schema (tables, columns, behavior of former DB functions/triggers now in server code, ER summary).

## design/

- **[design/ux-design-specification.md](design/ux-design-specification.md)** — Complete UX design specification and final direction.
- **[design/design.html](design/design.html)** / **[design-dark.html](design/design-dark.html)** / **[design-lesson.html](design/design-lesson.html)** — Approved HTML design mockups (light / dark / lesson).
- **[design/pacing-design.html](design/pacing-design.html)** — Pacing limits (max primers/day): new step-chip states, lesson-list notes, hero alternatives, adapted complete sheet. **In review.**
- **[design/README.md](design/README.md)** — Orientation for the design folder.
- **design/variations/** — Archive of exploratory design variations (folder).

## specs/

Feature specifications and plans. **See [specs/INDEX.md](specs/INDEX.md) for the detailed index.**

- **[specs/INDEX.md](specs/INDEX.md)** — Index of all specs & plans.
- **specs/content-seeding/** — Active spec: content-seeding pipeline (folder).
- **specs/plans/** — Superpowers-style implementation plans, `YYYY-MM-DD-<feature>.md` (folder).
- **specs/archive/** — Completed/implemented specs (folder).

## prompts/

- **[prompts/cmd-code-review.md](prompts/cmd-code-review.md)** — Adversarial senior-dev code-review prompt.
- **[prompts/design-variations.md](prompts/design-variations.md)** — Prompt for generating UI/UX design variations.

## ops/

- **[ops/production-owner-setup.md](ops/production-owner-setup.md)** — The production-setup steps only the owner can do (UpCloud, DNS, R2 backups, GitHub secrets, OAuth clients, vendor sign-ups, DPAs), and what agents do after each one. Server runbook: `server/deploy/README.md`.
- **[ops/backend-migration/](ops/backend-migration/)** — Background for the Supabase → Fastify + PostgreSQL migration (decided; see `specs/plans/2026-11-07-fastify-migration.md`).
  - **[01-hosting-cost-performance.md](ops/backend-migration/01-hosting-cost-performance.md)** — Supabase vs DigitalOcean/Hetzner/AWS/Fly/Railway/Atlas prices at 100k–1M MAU, break-even, performance.
  - **[02-migration-and-database.md](ops/backend-migration/02-migration-and-database.md)** — Self-hosted auth (same methods), schema/migrations/seeds in code, phased migration path, MongoDB vs PostgreSQL.

## qa/

- **[qa/setup.md](qa/setup.md)** — Admin runbook: granting the `users.qa_mode` flag, and the SQL scripts that set a tester to 100% progress or reset them to zero.
- **[qa/dev_notes.md](qa/dev_notes.md)** — Developer internals: how the QA skip-lesson control is wired and exactly how to remove it (the `qa_mode` flag itself stays).

## var/

- **[var/idea-box.md](var/idea-box.md)** — Ideas captured during product discovery.
- **[var/various-notes.md](var/various-notes.md)** — Assorted working notes.

## archive/

Historical / superseded documents. Not authoritative — kept for reference.

- **[archive/product-brief-eql-2025-11-07.md](archive/product-brief-eql-2025-11-07.md)** — Original product brief.
- **[archive/db-tech-decisions.md](archive/db-tech-decisions.md)** — Rationale behind DB schema decisions (TD-DB-00x); referenced by `data/db.md`.
