import { sql } from 'drizzle-orm';
import type { Tx } from './client.js';

/**
 * Serializes this transaction with every other transaction that locks the same user, until
 * commit or rollback. Call it first in a per-user read-check-write transaction (lesson
 * completion, quest commands) so concurrent requests of one user run one after another.
 *
 * A transaction-scoped advisory lock keyed on the user id: it needs no row to exist and
 * never blocks other users' writes or FK checks on `users`. The 64-bit hash keeps
 * collisions (which would only add needless waiting) negligible.
 */
export async function lockUser(tx: Tx, userId: string): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`);
}
