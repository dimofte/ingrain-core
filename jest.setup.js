/* eslint-env node */
// Provide dummy Supabase env vars so modules that construct the client at import
// time (lib/supabase.ts) don't throw "supabaseUrl is required." under Jest.
// Real values are only needed for e2e (Playwright), not unit tests.
process.env.EXPO_PUBLIC_SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'test-anon-key';
