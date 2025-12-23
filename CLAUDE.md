IMPORTANT: Follow the instructions in ./AGENTS.md (all instructions were moved there, to keep the DRY)


## Local testing via browser
Added hidden email login page at `/email-login` for local agent testing (email/password only).
Local test credentials for `/email-login`: user `test@eql.com`, password `test`


## Active Technologies
- TypeScript (strict mode) + Expo SDK, React Native Web, Tamagui, Supabase Auth, Expo Router, react-i18nex (001-unified-oauth-auth)
- Supabase (PostgreSQL) + AsyncStorage for session persistence 
  
- TypeScript (strict mode) with React Native Web via Expo SDK + Expo SDK, React Native Web, Tamagui (UI), TanStack Query v5 (data fetching), Zustand v4 (state), Expo Router (navigation), Supabase (backend) (001-dashboard-lesson-list)
- Supabase PostgreSQL for courses/lessons/progress data, AsyncStorage for TanStack Query persistence (001-dashboard-lesson-list)
