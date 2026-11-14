import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authUser, screenFeedback, users } from '../../db/schema/index.js';
import { ensureProfile } from '../auth/hooks.js';
import { lockUser } from '../db/lockUser.js';
import { AppError } from '../http/errors.js';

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

const feedbackBody = z.object({
  screen_id: z.guid(),
  lesson_id: z.guid(),
  course_id: z.guid(),
  screen_order: z.number().int(),
  category: z.string().min(1),
  comment: z.string().max(2000).nullish(),
});

/** Authenticated: register through `registerV1`. */
export async function meRoutes(app: FastifyInstance): Promise<void> {
  const { db } = app;

  const loadProfile = async (id: string) =>
    (await db.select(profileColumns).from(users).where(eq(users.id, id)))[0];

  app.get('/v1/me', async (request) => {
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

  // `user_id` always comes from the session; a `user_id` in the body is ignored (zod strips it).
  app.post('/v1/feedback', async (request, reply) => {
    const body = feedbackBody.parse(request.body);
    const comment = body.comment?.trim();
    await db.transaction(async (tx) => {
      await lockUser(tx, request.user.id);
      const [u] = await tx
        .select({ canReport: users.canReport })
        .from(users)
        .where(eq(users.id, request.user.id));
      if (!u?.canReport) throw new AppError(403, 'REPORTING_DISABLED', 'Reporting is disabled');
      try {
        await tx.insert(screenFeedback).values({
          userId: request.user.id,
          screenId: body.screen_id,
          lessonId: body.lesson_id,
          courseId: body.course_id,
          screenOrder: body.screen_order,
          category: body.category,
          comment: comment ? comment : null,
        });
      } catch (err) {
        const code = err as { code?: string; cause?: { code?: string } };
        if ((code.code ?? code.cause?.code) === '23503') {
          throw new AppError(400, 'VALIDATION', 'Unknown screen or lesson');
        }
        throw err;
      }
    });
    return reply.status(204).send();
  });
}
