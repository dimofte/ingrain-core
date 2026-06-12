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

## NEVER

- Edit `migrations/` directly, unless really necessary (fix bugs or compensate supabase CLI caveats)    
- Run `db diff` without stopping DB first
- Forget RLS when adding tables

## Auth Triggers

The `auth-triggers.sql` file contains triggers on `auth.users` that the CLI cannot diff.
Any changes there require MANUAL migration creation.

## Full Documentation

See `docs/core/project-context.md` → Database Schema Management
