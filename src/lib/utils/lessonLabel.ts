import type { LessonWithStatus } from '@/types';

/** Minimal shape of i18next's `t`, kept structural to avoid coupling to its types. */
type TranslateFn = (key: string, defaultValue: string) => string;

/**
 * Learner-facing label for a lesson within a topic card, derived from its kind.
 *
 * The DB only distinguishes theory vs practice (`lesson_type`). The three
 * practice kinds (anchor / review / recap) are encoded in the seeded lesson
 * name suffix — "— Practice" (anchor), "— Review", "— Recap" — per
 * docs/core/content-structure.md. That suffix is the only signal currently
 * available; if a dedicated practice-subtype column is ever added, switch this
 * to read it.
 *
 *   theory                → "Discover"
 *   practice "— Review"   → "Refresh"
 *   practice "— Recap"    → "Reconnect"
 *   practice (anchor)     → "Lock In"
 *
 * Strings are routed through i18n; pass the `t` from `useTranslation()`.
 */
export function lessonKindLabel(
  lesson: Pick<LessonWithStatus, 'lesson_type' | 'name'>,
  t: TranslateFn
): string {
  if (lesson.lesson_type === 'theory') return t('topicCard.kind.discover', 'Discover');
  if (/—\s*Review$/.test(lesson.name)) return t('topicCard.kind.refresh', 'Refresh');
  if (/—\s*Recap$/.test(lesson.name)) return t('topicCard.kind.reconnect', 'Reconnect');
  return t('topicCard.kind.lockIn', 'Lock In');
}
