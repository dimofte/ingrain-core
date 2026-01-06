# Quickstart: Schema-First Database Workflow

**For**: AI Agents and Developers
**Feature**: Schema-First Database Workflow

## TL;DR

**Schema files are authoritative. Migrations are generated builds.**

```bash
# To modify the database:
1. Edit supabase/schemas/*.sql    # Change the authoritative source
2. supabase stop                   # Stop local DB
3. supabase db diff -f <name>      # Generate migration
4. Review migration (see checklist) # Verify before applying
5. supabase db reset               # Apply changes
```

## Schema File Location

```
supabase/schemas/
├── extensions.sql       # Extensions
├── tables.sql           # Tables (edit this for new columns/tables)
├── indexes.sql          # Indexes
├── functions.sql        # Functions and RPCs
├── rls-policies.sql     # RLS policies
└── auth-triggers.sql    # Auth triggers (MANUAL - see below)
```

**Load order** is controlled by `schema_paths` in `supabase/config.toml`, not file names.

## Common Tasks

### Add a New Table

1. Open `supabase/schemas/tables.sql`
2. Add table definition at end (respect dependency order)
3. Add `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`
4. Open `supabase/schemas/rls-policies.sql`
5. Add RLS policies for the new table
6. Generate and review migration

### Add a Column to Existing Table

1. Open `supabase/schemas/tables.sql`
2. Find the table, add the column
3. Generate and review migration

### Add a Function/RPC

1. Open `supabase/schemas/functions.sql`
2. Add `CREATE OR REPLACE FUNCTION ...`
3. Generate and review migration

### Add an Index

1. Open `supabase/schemas/indexes.sql`
2. Add `CREATE INDEX ...`
3. Generate and review migration

## Migration Review Checklist

**ALWAYS check generated migrations for these known CLI issues:**

| Check | Why |
|-------|-----|
| Auth triggers present? | CLI misses triggers on `auth.users` |
| RLS policy changes correct? | CLI misses `ALTER POLICY` |
| No unexpected DROPs? | Destructive changes need extra scrutiny |
| Functions complete? | Verify function bodies weren't truncated |
| Indexes included? | Sometimes partial indexes are missed |

## Things CLI Cannot Diff

These MUST be added to migrations manually:

- Triggers on `auth.users` (auth schema)
- Realtime publications
- `ALTER POLICY` statements
- Custom domains
- Schema privileges
- Comments on objects

## DO NOT

- Edit files in `supabase/migrations/` directly
- Run `supabase db diff` without stopping local DB first
- Apply migrations without reviewing them
- Forget RLS policies when adding tables

## Quick Commands

```bash
# Generate migration
supabase db diff -f my_change

# Apply all migrations (reset local DB)
supabase db reset

# Dump current DB state (for verification)
supabase db dump --local -f dump.sql

# Start fresh local DB
supabase stop && supabase start
```
