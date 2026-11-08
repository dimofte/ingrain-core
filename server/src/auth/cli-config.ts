// Entry point for `@better-auth/cli generate` only (never imported by the app).
import { createAuth } from './auth.js';
import type { Db } from '../db/client.js';

export const auth = createAuth({} as Db);
