# Database: Schema-First Workflow

**⚠️ Schema files are AUTHORITATIVE. Migrations are GENERATED.**

## Quick Start

```bash
# To modify the database:
1. Edit supabase/schemas/*.sql    # Change the source
2. supabase stop                   # Stop local DB
3. supabase db diff -f <name>      # Generate migration
4. Review migration                # Check for CLI issues
5. supabase db reset               # Apply changes
```

## Schema Files

```
schemas/
├── extensions.sql      # Extensions
├── tables.sql          # Tables (add columns/tables here)
├── indexes.sql         # Indexes
├── functions.sql       # Functions and RPCs
├── rls-policies.sql    # RLS policies
└── auth-triggers.sql   # Auth triggers (MANUAL)
```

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

## NEVER

- Edit `migrations/` directly, unless really necessary (fix bugs or compensate supabase CLI caveats)    
- Run `db diff` without stopping DB first
- Forget RLS when adding tables

## Auth Triggers

The `auth-triggers.sql` file contains triggers on `auth.users` that the CLI cannot diff.
Any changes there require MANUAL migration creation.

## Full Documentation

See `docs/core/project-context.md` → Database Schema Management
