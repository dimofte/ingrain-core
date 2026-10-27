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
| `tables.sql` | All table definitions (add columns/tables here) |
| `indexes.sql` | All indexes |
| `functions.sql` | Functions, RPCs, triggers |
| `rls-policies.sql` | Row Level Security policies |
| `auth-triggers.sql` | Auth schema triggers (MANUAL) |

## SECURITY DEFINER functions: ALWAYS check the caller

`SECURITY DEFINER` functions bypass RLS. Any such function callable by `authenticated` that takes a
user id (`p_user_id`) MUST start with:

```sql
IF p_user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
  RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
END IF;
```

(or take no user id and use `auth.uid()` directly). Also: `SET search_path = ''`, and
`REVOKE EXECUTE ... FROM PUBLIC, anon` + `GRANT EXECUTE ... TO authenticated` (hand-add these to the
generated migration — `db diff` omits them). Add a case to `supabase/tests/database/rpc_user_id_guard.test.sql`.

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

## Auth Triggers

The `auth-triggers.sql` file contains triggers on `auth.users` that the CLI cannot diff.
Any changes there require MANUAL migration creation.

## NEVER

- Edit `migrations/` directly, unless really necessary (fix bugs or compensate supabase CLI caveats)
- Run `db diff` without stopping DB first
- Forget RLS when adding tables

## Documentation

Full details: `docs/core/project-context.md` → Database Schema Management
