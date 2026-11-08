import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { authUser, users } from '../../db/schema/index.js';
import { ensureProfile } from '../auth/hooks.js';
import { AppError } from '../http/errors.js';
import { requireUser } from '../http/requireUser.js';

/** The 14 `UserProfile` fields of `src/hooks/useUserProfile.ts`, in snake_case. */
const profileColumns = {
  id: users.id,
  email: users.email,
  display_name: users.displayName,
  timezone: users.timezone,
  onboarding_completed: users.onboardingCompleted,
  notifications_enabled: users.notificationsEnabled,
  notification_time: users.notificationTime,
  notification_types: users.notificationTypes,
  last_notification_at: users.lastNotificationAt,
  created_at: users.createdAt,
  last_login_at: users.lastLoginAt,
  auth_provider: users.authProvider,
  can_report: users.canReport,
  qa_mode: users.qaMode,
};

export async function meRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  const loadProfile = async (id: string) =>
    (await db.select(profileColumns).from(users).where(eq(users.id, id)))[0];

  app.get('/v1/me', { preHandler: requireUser }, async (request) => {
    const { id } = request.user;
    const profile = await loadProfile(id);
    if (profile) return profile;

    // Repair: the profile insert runs after the auth user commit, so it can be missing.
    const [account] = await db
      .select({ id: authUser.id, email: authUser.email, name: authUser.name })
      .from(authUser)
      .where(eq(authUser.id, id));
    if (!account) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    await ensureProfile(db, account);
    const repaired = await loadProfile(id);
    if (!repaired) throw new Error('profile repair failed');
    return repaired;
  });
}
