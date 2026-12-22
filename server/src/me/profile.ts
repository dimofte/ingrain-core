import { users, userStreaks } from '../../db/schema/index.js';
import type { Db } from '../db/client.js';

/** Creates the `users` and `user_streaks` rows of a user. Idempotent. */
export async function ensureProfile(db: Db, id: string): Promise<void> {
  await db.insert(users).values({ id }).onConflictDoNothing();
  await db.insert(userStreaks).values({ userId: id }).onConflictDoNothing();
}
