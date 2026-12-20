import type { LessonWithStatus } from '@/types';

/** Minimal shape of i18next's `t`, kept structural to avoid coupling to its types. */
type TranslateFn = (key: string, defaultValue: string) => string;

/** The four learner-facing kinds of lesson shown as steps in a topic card. */
export type LessonKind = 'discover' | 'anchor' | 'refresh' | 'reconnect';

/**
 * Classify a lesson into its learner-facing kind.
 *
 * The DB only distinguishes theory vs practice (`lesson_type`). The three
 * practice kinds (anchor / review / recap) are encoded in the seeded lesson
 * name suffix — "— Practice" (anchor), "— Review", "— Recap" — per
 * docs/core/content-structure.md. That suffix is the only signal currently
 * available; if a dedicated practice-subtype column is ever added, switch this
 * to read it.
 *
 * Caveat: a content-authored `name` override on a *practice* lesson defeats the suffix
 * sniff and yields "anchor". Only theory lessons carry overrides today, and an explicit
 * `label`/`icon` override supersedes the kind-derived display anyway.
 *
 *   theory                → "discover"
 *   practice "— Review"   → "refresh"
 *   practice "— Recap"    → "reconnect"
 *   practice (anchor)     → "anchor"
 */
export function lessonKind(lesson: Pick<LessonWithStatus, 'lesson_type' | 'name'>): LessonKind {
  if (lesson.lesson_type === 'theory') return 'discover';
  if (/—\s*Review$/.test(lesson.name)) return 'refresh';
  if (/—\s*Recap$/.test(lesson.name)) return 'reconnect';
  return 'anchor';
}

const KIND_I18N: Record<LessonKind, { key: string; default: string }> = {
  discover: { key: 'topicCard.kind.discover', default: 'Discover' },
  anchor: { key: 'topicCard.kind.anchor', default: 'Anchor' },
  refresh: { key: 'topicCard.kind.refresh', default: 'Refresh' },
  reconnect: { key: 'topicCard.kind.reconnect', default: 'Reconnect' },
};

/**
 * Learner-facing label for a lesson within a topic card. Uses the content-authored
 * `label` override when present (already in the content's language, so not routed through
 * i18n); otherwise derives it from the lesson's kind. Pass the `t` from `useTranslation()`.
 */
export function lessonKindLabel(
  lesson: Pick<LessonWithStatus, 'lesson_type' | 'name' | 'label'>,
  t: TranslateFn
): string {
  if (lesson.label) return lesson.label;
  const { key, default: defaultValue } = KIND_I18N[lessonKind(lesson)];
  return t(key, defaultValue);
}
