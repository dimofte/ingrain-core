# Database: Schema-First Workflow

This project uses schema-first database management. Schema files are the source of truth; migrations are generated artifacts.

**⚠️ Schema files are AUTHORITATIVE. Migrations are GENERATED.**

## Workflow

1. **Edit schema files** in `supabase/schemas/` (not migrations — see NEVER below)
2. **Stop local DB**: `supabase stop`
3. **Generate migration**: `supabase db diff -f <descriptive_name>`
4. **Review migration** for CLI issues (see checklist below)
5. **Apply changes**: `supabase db reset`

## Schema File Structure

| File | Contents |
|------|----------|
| `extensions.sql` | PostgreSQL extensions |
| `tables.sql` | All table definitions |
| `indexes.sql` | All indexes |
| `functions.sql` | Functions, RPCs, triggers |
| `rls-policies.sql` | Row Level Security policies |
| `auth-triggers.sql` | Auth schema triggers (MANUAL) |

## Migration Review Checklist

Always verify generated migrations include:
- [ ] Auth triggers (CLI misses these - check `auth-triggers.sql`)
- [ ] RLS policy changes (CLI misses `ALTER POLICY`)
- [ ] No unexpected DROP statements
- [ ] Complete function bodies
- [ ] All indexes

## CLI Limitations

The CLI `db diff` cannot capture:
- Triggers on `auth.users`
- Realtime publications
- ALTER POLICY statements
- Custom domains
- Schema privileges
- Comments on objects

For these, create manual migration files.

## NEVER

- Edit `migrations/` directly, unless really necessary (fix bugs or compensate supabase CLI caveats)
- Run `db diff` without stopping DB first
- Forget RLS when adding tables

## Documentation

Full details: `docs/core/project-context.md` → Database Schema Management
