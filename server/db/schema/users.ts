import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUser } from './auth.js';
import { courses, lessons, quests, screens, sections, topics } from './content.js';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const users = pgTable('users', {
  id: uuid('id')
    .primaryKey()
    .references(() => authUser.id, { onDelete: 'cascade' }),
  email: text('email'),
  displayName: text('display_name'),
  timezone: text('timezone'),
  onboardingCompleted: boolean('onboarding_completed').default(false),
  notificationsEnabled: boolean('notifications_enabled').default(true),
  notificationTime: time('notification_time'),
  notificationTypes: text('notification_types').array(),
  lastNotificationAt: ts('last_notification_at'),
  createdAt: ts('created_at').defaultNow(),
  lastLoginAt: ts('last_login_at'),
  authProvider: text('auth_provider'),
  canReport: boolean('can_report').notNull().default(true),
  qaMode: boolean('qa_mode').notNull().default(false),
});

export const userStreaks = pgTable('user_streaks', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  currentStreak: integer('current_streak').default(0),
  longestStreak: integer('longest_streak').default(0),
  lastActivityDate: date('last_activity_date', { mode: 'string' }),
  milestoneCelebrated: integer('milestone_celebrated'),
  activeDays: integer('active_days').notNull().default(0),
});

/** Mostly for analytics. Prefer user_course_progress for real-time progress tracking. */
export const userLessonProgress = pgTable(
  'user_lesson_progress',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    isCompleted: boolean('is_completed').default(false),
    completedAt: ts('completed_at'),
    timeSpentSeconds: integer('time_spent_seconds').default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.lessonId] }),
    index('idx_user_lesson_progress_lesson_id').on(t.lessonId),
  ]
);

export const userCourseProgress = pgTable(
  'user_course_progress',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    completedAt: ts('completed_at'),
    currentSectionId: uuid('current_section_id').references(() => sections.id),
    currentTopicId: uuid('current_topic_id').references(() => topics.id),
    currentLessonId: uuid('current_lesson_id').references(() => lessons.id),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.courseId] }),
    index('idx_user_course_progress_course_id').on(t.courseId),
    index('idx_user_course_progress_current_topic_id').on(t.currentTopicId),
    index('idx_user_course_progress_current_lesson_id').on(t.currentLessonId),
    index('idx_user_course_progress_current_section_id').on(t.currentSectionId),
  ]
);

/**
 * Tracks exercise failures for adaptive repetition. Exercises are reviewed in future lessons
 * until is_last_correct = true. Screen content is fetched fresh from screens during review.
 */
export const userExerciseMistakes = pgTable(
  'user_exercise_mistakes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    screenId: uuid('screen_id').references(() => screens.id, { onDelete: 'cascade' }),
    /** Source lesson where the mistake occurred. Used for current-lesson and same-lesson exclusion. */
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    isLastCorrect: boolean('is_last_correct').default(true),
    selectedAnswer: jsonb('selected_answer'),
    repCount: smallint('rep_count').notNull().default(1),
    /** First failure timestamp. FIFO selection (older first) and same-day exclusion. */
    createdAt: ts('created_at').notNull().defaultNow(),
    /** Last attempt timestamp. Updated on each retry attempt. */
    attemptedAt: ts('attempted_at').notNull().defaultNow(),
  },
  (t) => [
    unique('user_exercise_mistakes_user_screen_unique').on(t.userId, t.screenId),
    index('idx_mistakes_cross_lesson_review')
      .on(t.userId, t.isLastCorrect, t.createdAt)
      .where(sql`${t.isLastCorrect} = FALSE`),
    index('idx_user_exercise_mistakes_lesson_id').on(t.lessonId),
    index('idx_user_exercise_mistakes_screen_id').on(t.screenId),
  ]
);

/** User-reported problems on a lesson screen. category is a stable id from FEEDBACK_CATEGORIES; comment optional. */
export const screenFeedback = pgTable(
  'screen_feedback',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    screenId: uuid('screen_id')
      .notNull()
      .references(() => screens.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id').notNull(),
    screenOrder: integer('screen_order').notNull(),
    category: text('category').notNull(),
    comment: text('comment'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('idx_screen_feedback_screen_id').on(t.screenId),
    index('idx_screen_feedback_user_id').on(t.userId),
    index('idx_screen_feedback_lesson_id').on(t.lessonId),
    index('idx_screen_feedback_created_at').on(t.createdAt.desc().nullsFirst()),
  ]
);

/** Per-user quest state, one row per user x quest. */
export const userQuests = pgTable(
  'user_quests',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questId: uuid('quest_id')
      .notNull()
      .references(() => quests.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('available'),
    progressReps: integer('progress_reps').default(0),
    timesCompleted: integer('times_completed').default(0),
    totalReps: integer('total_reps').default(0),
    unlockedAt: ts('unlocked_at'),
    firstAddedAt: ts('first_added_at'),
    currentAddedAt: ts('current_added_at'),
    completedAt: ts('completed_at'),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.questId] }),
    check('user_quests_status_check', sql`${t.status} IN ('available', 'active', 'archived')`),
    /** Cheap dashboard read: a user's active quests only (<= 5 by the cap). */
    index('idx_user_quests_active')
      .on(t.userId)
      .where(sql`${t.status} = 'active'`),
    index('idx_user_quests_quest_id').on(t.questId),
  ]
);

export const userActivities = pgTable(
  'user_activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    activityType: text('activity_type').notNull(),
    referenceId: uuid('reference_id'),
    metadata: jsonb('metadata'),
    createdAt: ts('created_at').defaultNow(),
  },
  (t) => [index('idx_user_activities_feed').on(t.userId, t.createdAt.desc().nullsFirst())]
);

/**
 * Idempotency keys of applied quest actions (`Idempotency-Key` header). A replayed key is a
 * no-op, so a client may re-send a queued write it cannot confirm. Written in the action's
 * own transaction; rows older than `REQUEST_KEY_TTL_DAYS` are pruned per user on write.
 */
export const requestKeys = pgTable(
  'request_keys',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    key: uuid('key').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })]
);
