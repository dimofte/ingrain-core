import { eq } from 'drizzle-orm';
import { users } from '../../db/schema/index.js';
import { AppError } from '../http/errors.js';
import type { Tx } from './client.js';

/**
 * Serializes this transaction with every other transaction that locks the same user, until
 * commit or rollback. Call it first in a per-user read-check-write transaction (lesson
 * completion, quest commands) so concurrent requests of one user run one after another.
 *
 * Locks the user's `users` row `FOR NO KEY UPDATE`: it conflicts with itself but not with
 * the `FOR KEY SHARE` locks that FK checks take, so inserts into child tables are not
 * blocked. No `users` row (profile gone) → 401 `UNAUTHORIZED`, before any write.
 */
export async function lockUser(tx: Tx, userId: string): Promise<void> {
  const [row] = await tx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .for('no key update');
  if (!row) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
}
