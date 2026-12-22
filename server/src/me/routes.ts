import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { users } from '../../db/schema/index.js';
import { ensureProfile } from './profile.js';

/** The `UserProfile` fields of the app's `useUserProfile` hook, in snake_case. */
const profileColumns = {
  id: users.id,
  timezone: users.timezone,
  onboarding_completed: users.onboardingCompleted,
  notifications_enabled: users.notificationsEnabled,
  notification_time: users.notificationTime,
  notification_types: users.notificationTypes,
  last_notification_at: users.lastNotificationAt,
  created_at: users.createdAt,
  qa_mode: users.qaMode,
};

/** Needs a user: register through `registerV1`. */
export async function meRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  const loadProfile = async (id: string) =>
    (await db.select(profileColumns).from(users).where(eq(users.id, id)))[0];

  app.get('/v1/me', async (request) => {
    const { id } = request.user;
    const profile = await loadProfile(id);
    if (profile) return profile;

    // Repair: the identity can know a user whose profile row does not exist yet.
    await ensureProfile(db, id);
    const repaired = await loadProfile(id);
    if (!repaired) throw new Error('profile repair failed');
    return repaired;
  });
}
