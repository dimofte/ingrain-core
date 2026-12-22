import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow();

export const courses = pgTable('courses', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  isPublished: boolean('is_published').default(false),
  createdAt: createdAt(),
});

export const sections = pgTable(
  'sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    sectionOrder: smallint('section_order').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('idx_sections_course_id').on(t.courseId)]
);

export const topics = pgTable(
  'topics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sectionId: uuid('section_id').references(() => sections.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    order: smallint('order').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('idx_topics_section_id').on(t.sectionId)]
);

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    topicId: uuid('topic_id').references(() => topics.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    lessonType: text('lesson_type'),
    order: smallint('order').notNull(),
    /** Content override for the node's short word; NULL = app kind-default. */
    label: text('label'),
    /** Content override: a lucide icon name; NULL/unknown = app kind-default. */
    icon: text('icon'),
    createdAt: createdAt(),
    /** Set by content-seeding; gates no-op re-apply (NULL = never seeded). */
    seedHash: text('seed_hash'),
  },
  (t) => [
    check('lessons_lesson_type_check', sql`${t.lessonType} IN ('theory', 'practice')`),
    index('idx_lessons_topic_id').on(t.topicId),
  ]
);

export const screens = pgTable(
  'screens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'cascade' }),
    screenOrder: smallint('screen_order').notNull(),
    screenType: text('screen_type'),
    content: jsonb('content').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow(),
  },
  (t) => [
    check(
      'screens_screen_type_check',
      sql`${t.screenType} IN ('info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching')`
    ),
    unique('screens_lesson_id_screen_order_key').on(t.lessonId, t.screenOrder),
    index('idx_screens_lesson_id').on(t.lessonId),
  ]
);

/** Catalog, content-authored, unlocked by completing the linked lesson. One lesson unlocks N quests. */
export const quests = pgTable(
  'quests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    guidance: text('guidance'),
    tips: text('tips').array(),
    questType: text('quest_type').notNull(),
    targetReps: smallint('target_reps').notNull().default(1),
    displayOrder: smallint('display_order').default(0),
    isPublished: boolean('is_published').default(false),
    createdAt: createdAt(),
  },
  (t) => [
    check('quests_quest_type_check', sql`${t.questType} IN ('one_time', 'countable')`),
    check('quests_target_reps_check', sql`${t.targetReps} BETWEEN 1 AND 18`),
    index('idx_quests_lesson_id').on(t.lessonId),
  ]
);
