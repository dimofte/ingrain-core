# docs/ — Index

Map of the `docs/` folder. Start here to find a document. Documented two levels deep: top-level folders and their immediate contents; deeper subfolders are named but their contents are not enumerated here (specs are detailed in [specs/INDEX.md](specs/INDEX.md)).

> **Maintenance:** This index is **mandatory to keep current**. Whenever the structure of `docs/` changes (add / move / rename / remove a file or subfolder), update this file in the same change. Structural changes under `docs/specs/` go in [specs/INDEX.md](specs/INDEX.md) instead.

---

## Top level

| Path | What it is |
|------|------------|
| [INDEX.md](INDEX.md) | This index. |
| [core/](#core) | Canonical, authoritative product / architecture / process docs. |
| [design/](#design) | UX and visual design documentation. |
| [specs/](#specs) | Per-feature specifications & implementation plans. |
| [ops/](#ops) | Operations: production setup, and QA tooling (the `qa_mode` flag, admin progress scripts). |
| [archive/](#archive) | Superseded and point-in-time documents (historical). |

---

## core/

The authoritative source-of-truth docs. See the documentation priority in `AGENTS.md`.

- **[core/project-context.md](core/project-context.md)** — Project-specific implementation rules (query keys, offline writes, API format, schema workflow) and the remove-before-production list. Authoritative for day-to-day coding.
- **[core/architecture.md](core/architecture.md)** — Tech stack, architectural decisions, system boundaries, and rationale.
- **[core/db.md](core/db.md)** — What each table is for, which server code writes it, and the write rules. Columns live in the Drizzle schema (`server/db/schema/`).
- **[core/content-structure.md](core/content-structure.md)** — How learning content (courses → sections → topics → lessons → screens) is structured.

## design/

- **[design/ux-design-specification.md](design/ux-design-specification.md)** — Design intent and cross-screen UX rules (tokens are in `client/tamagui.config.ts`).
- **[design/design.html](design/design.html)** / **[design-lesson.html](design/design-lesson.html)** — HTML mockups (main screens / lesson screens).
- **[design/pacing-design.html](design/pacing-design.html)** — Daily primer pacing limits (implemented; code comments reference it).
- **[design/README.md](design/README.md)** — Orientation for the design folder.

## specs/

Feature specifications and plans. **See [specs/INDEX.md](specs/INDEX.md) for the detailed index.**

- **[specs/INDEX.md](specs/INDEX.md)** — Index of all specs & plans.
- **specs/content-seeding/** — Active spec: content-seeding pipeline (folder).
- **specs/plans/** — Superpowers-style implementation plans, `YYYY-MM-DD-<feature>.md` (folder).
- **specs/archive/** — Completed specs, and `archive/plans/` for plans from the Supabase era (folder).

## ops/

- **[ops/production-owner-setup.md](ops/production-owner-setup.md)** — The production-setup steps only the owner can do (Hostinger VPS, DNS, R2 backups, GitHub secrets, OAuth clients, vendor sign-ups, DPAs), and what agents do after each one. Server runbook: `server/deploy/README.md`.
- **[ops/qa-setup.md](ops/qa-setup.md)** — Admin runbook: granting the `users.qa_mode` flag, and the SQL scripts that set a tester to 100% progress or reset them to zero.
- **[ops/qa-dev-notes.md](ops/qa-dev-notes.md)** — Developer internals: how the QA skip-lesson control is wired and exactly how to remove it (the `qa_mode` flag itself stays).

## archive/

Historical / superseded documents. Not authoritative — kept for reference.

- **[archive/product-brief-eql-2025-11-07.md](archive/product-brief-eql-2025-11-07.md)** — Original product brief.
- **[archive/PRD-v0.1.md](archive/PRD-v0.1.md)** — First Product Requirements Document (vision, scope, NFRs; Supabase-era tech).
- **[archive/epics-v0.1.md](archive/epics-v0.1.md)** — First epic & story breakdown.
- **[archive/data-requirements-v0.1.md](archive/data-requirements-v0.1.md)** — First data-requirements list (replaced by `core/db.md`).
- **[archive/db-tech-decisions.md](archive/db-tech-decisions.md)** — Rationale behind early DB schema decisions (TD-DB-00x, Supabase era).
- **archive/ops/backend-migration/** — Research behind the Supabase → Fastify + PostgreSQL move (hosting cost, self-hosted auth, migration path).
- **archive/design/** — Design explorations and superseded mockups (palette variations, old dark-mode mock, temp mockups).
- **archive/prompts/** — Old prompt templates (adversarial code review, design variations).
