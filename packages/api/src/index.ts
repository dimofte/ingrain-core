/** Public interface of the API package. A host server needs nothing else. */
export { createApi, type ApiOptions } from './app.js';
export { loadConfig, type Config } from './config.js';
export { localProfile, LOCAL_PROFILE_ID, type Identity, type RequestUser } from './identity.js';
export { AppError } from './http/errors.js';
export { ensureProfile } from './me/profile.js';
export { createDb, type Db } from './db/client.js';
export { coreMigrations, runMigrations, type MigrationSet } from '../db/migrate.js';
export { runSeeds, sampleContentDir, type SeedOptions } from '../db/seed.js';
