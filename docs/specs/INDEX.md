# docs/specs/ — Feature Specs & Plans Index

> **Maintenance:** Keep this index current. Plans are listed **once implemented**, not at creation.
> See [`AGENTS.md`](AGENTS.md) for the conventions.

## Specs

| Spec | Summary |
|------|---------|
| [content-seeding/content-source-contract.md](content-seeding/content-source-contract.md) | The file format of a course and how it becomes seed SQL. |

## Plans (`plans/`)

| Plan | Summary |
|------|---------|
| [plans/2026-12-22-app-kit.md](plans/2026-12-22-app-kit.md) | Removes accounts and personal data, adds the local profile and the sample course, and splits the code into `@ingrain/app`, `@ingrain/api` and two demo apps. |
| [plans/2026-12-02-offline-sync-hardening.md](plans/2026-12-02-offline-sync-hardening.md) | Queued offline writes survive a kill and reopen, go out in order, and quest actions apply once (`Idempotency-Key`). Design: [plans/2026-12-02-offline-sync-hardening-design.md](plans/2026-12-02-offline-sync-hardening-design.md). |

Plans from before December 2026 describe replaced code. They are in the git history
(`docs/specs/archive/`).
