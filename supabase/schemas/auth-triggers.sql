-- Schema-First Database: Auth Triggers
-- Load order: 6 of 6 (controlled by schema_paths in config.toml)
-- This file is AUTHORITATIVE. Migrations are generated artifacts.

-- ============================================
-- ⚠️  MANUAL MIGRATION REQUIRED
-- ============================================
-- IMPORTANT: Supabase CLI `db diff` CANNOT detect changes to triggers on auth.users.
-- Any changes to this file MUST be manually added to migration files.
-- The CLI will NOT generate migrations for these triggers automatically.
--
-- When modifying this file:
-- 1. Make your changes here (keep schema files authoritative)
-- 2. Manually create a migration file with the changes
-- 3. Run `supabase db reset` to apply
-- ============================================

-- Trigger for new user creation (creates profile and streaks)
-- The function handle_new_user() is defined in functions.sql
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
