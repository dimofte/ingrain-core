/**
 * Primer pacing limits.
 *
 * Slows the learner down when they try to take on too many *primers*
 * (`lesson_type = 'theory'`) in one day. See
 * docs/specs/plans/2026-08-06-primer-pacing-limits.md.
 *
 *  - soft limit — beyond the first primer of the day, the next primer in a
 *    *different* topic is de-emphasised but still openable.
 *  - hard limit — once primers have been completed in 2 different topics today,
 *    a primer in a third topic is held until tomorrow.
 *  - primers inside a topic already opened today are never limited, and drills
 *    (`lesson_type = 'practice'`) are never limited at all.
 *  - the opening arc (the course's first topic — 1.1 as the course is authored
 *    today) is silently exempt: never limited, and never counted toward the day's
 *    tally. The first topic past it is therefore the first that can be spent, so a
 *    day that starts at 1.1 reaches the soft limit at 2.2 and the hard limit at 2.3.
 *
 * Everything here is pure; the "what did I finish today" input comes from
 * `fetchLessonsCompletedToday`.
 */

import { lessonKind } from '@/lib/utils/lessonLabel';
import type { SectionWithTopics } from '@/types/section';
import type { LessonWithStatus } from '@/types/lesson';

export type PacingState = 'none' | 'soft' | 'hard';

/** Topics in the encouraged opening arc — the course's first. */
export const EXEMPT_TOPIC_COUNT = 1;

/** Distinct topics that may hold new primers in a single day. */
export const MAX_TOPICS_PER_DAY = 2;

/** What the user has already spent today, after exempt topics and drills are removed. */
export type TodaysPrimers = {
  /** Number of non-exempt primers completed today. */
  primerCount: number;
  /** Distinct topics those primers belong to. */
  topicIds: ReadonlySet<string>;
};

export const NO_PRIMERS_TODAY: TodaysPrimers = { primerCount: 0, topicIds: new Set<string>() };

/** The first {@link EXEMPT_TOPIC_COUNT} topics in course order. */
export function exemptTopicIds(sections: readonly SectionWithTopics[]): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const section of sections) {
    for (const topic of section.topics) {
      if (ids.size >= EXEMPT_TOPIC_COUNT) return ids;
      ids.add(topic.id);
    }
  }
  return ids;
}

/**
 * Reduce today's completed lesson ids to the pacing tally, resolving each id
 * against the cached course structure (so no extra request is needed).
 */
export function summarizeToday(
  completedLessonIds: readonly string[],
  sections: readonly SectionWithTopics[]
): TodaysPrimers {
  const exempt = exemptTopicIds(sections);

  const lessonIndex = new Map<string, { lessonType: string; topicId: string }>();
  for (const section of sections) {
    for (const topic of section.topics) {
      for (const lesson of topic.lessons) {
        lessonIndex.set(lesson.id, { lessonType: lesson.lesson_type, topicId: topic.id });
      }
    }
  }

  let primerCount = 0;
  const topicIds = new Set<string>();
  // Dedupe: the same lesson id must never be counted twice (e.g. an optimistic
  // append racing the server refetch).
  for (const lessonId of new Set(completedLessonIds)) {
    const entry = lessonIndex.get(lessonId);
    if (!entry || entry.lessonType !== 'theory' || exempt.has(entry.topicId)) continue;
    primerCount += 1;
    topicIds.add(entry.topicId);
  }

  return { primerCount, topicIds };
}

/**
 * True while the anchor drill that follows the day's last counting primer is still
 * unfinished.
 *
 * A primer on its own is half a topic: reading it and never anchoring it is exactly the
 * pattern the pacing limits exist to discourage. So the dashboard hero keeps pointing
 * *forward* (at that anchor) until it is done, and only then turns around into the
 * 'Latest topic' card. False when the primer has no anchor after it — nothing to wait for.
 *
 * Reads the cached structure only: the anchor of a primer completed today can only have
 * been completed today too, lessons being strictly sequential.
 */
export function isAnchorPending(
  sections: readonly SectionWithTopics[],
  completedLessonIds: readonly string[]
): boolean {
  const exempt = exemptTopicIds(sections);
  const done = new Set(completedLessonIds);

  // Lessons following the last counting primer of the day, within its own topic.
  let rest: readonly LessonWithStatus[] = [];
  for (const section of sections) {
    for (const topic of section.topics) {
      if (exempt.has(topic.id)) continue;
      topic.lessons.forEach((lesson, i) => {
        if (lesson.lesson_type === 'theory' && done.has(lesson.id)) {
          rest = topic.lessons.slice(i + 1);
        }
      });
    }
  }

  const next = rest[0];
  return !!next && lessonKind(next) === 'anchor' && next.status !== 'complete';
}

/** True once the day's two-topic budget is spent — drives the hero's fallback copy. */
export function isAtHardLimit(today: TodaysPrimers): boolean {
  return today.topicIds.size >= MAX_TOPICS_PER_DAY;
}

/** Pacing state for a single lesson. See the module docblock for the rules. */
export function pacingForLesson(
  lesson: Pick<LessonWithStatus, 'lesson_type'>,
  topicId: string,
  today: TodaysPrimers,
  exempt: ReadonlySet<string>
): PacingState {
  if (lesson.lesson_type !== 'theory') return 'none';
  if (exempt.has(topicId)) return 'none';
  // Any number of primers is allowed inside a topic already opened today.
  if (today.topicIds.has(topicId)) return 'none';
  if (isAtHardLimit(today)) return 'hard';
  if (today.primerCount >= 1) return 'soft';
  return 'none';
}

/**
 * Mark the pacing state on the course structure's `current` lesson.
 *
 * Only the single current lesson can ever be limited — the app has exactly one
 * active topic at a time, and complete/locked steps carry their own meaning.
 * Returns the input array unchanged when nothing is limited, so callers can use
 * the result as a stable memo value.
 */
export function applyPacingToStructure(
  sections: readonly SectionWithTopics[],
  completedLessonIds: readonly string[]
): SectionWithTopics[] {
  const unchanged = sections as SectionWithTopics[];
  if (!sections.length || !completedLessonIds.length) return unchanged;

  const today = summarizeToday(completedLessonIds, sections);
  if (today.primerCount === 0) return unchanged;

  const exempt = exemptTopicIds(sections);
  let changed = false;

  const next = sections.map((section) => ({
    ...section,
    topics: section.topics.map((topic) => ({
      ...topic,
      lessons: topic.lessons.map((lesson) => {
        if (lesson.status !== 'current') return lesson;
        const pacing = pacingForLesson(lesson, topic.id, today, exempt);
        if (pacing === lesson.pacing) return lesson;
        changed = true;
        return { ...lesson, pacing };
      }),
    })),
  }));

  return changed ? next : unchanged;
}
