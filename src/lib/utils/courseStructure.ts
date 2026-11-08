import type { TopicWithLessons, TopicStatus, LessonStatus } from '@/types';
import type { SectionWithTopics, SectionStatus } from '@/types/section';

// Extended progress type for status computation
export type CourseProgressExtended = {
  currentLessonId: string | null;
  currentTopicId: string | null;
  currentSectionId: string | null;
  completedAt: string | null;
};

/**
 * Infer current topic and section IDs from current lesson ID.
 */
export function inferProgressFromLesson(
  currentLessonId: string | null,
  completedAt: string | null,
  lessons: Array<{ id: string; topic_id: string | null }>,
  topics: Array<{ id: string; section_id: string | null }>
): CourseProgressExtended {
  if (!currentLessonId) {
    return {
      currentLessonId: null,
      currentTopicId: null,
      currentSectionId: null,
      completedAt,
    };
  }

  // Find the lesson's topic
  const lesson = lessons.find((l) => l.id === currentLessonId);
  const currentTopicId = lesson?.topic_id ?? null;

  // Find the topic's section
  const topic = currentTopicId ? topics.find((t) => t.id === currentTopicId) : null;
  const currentSectionId = topic?.section_id ?? null;

  return {
    currentLessonId,
    currentTopicId,
    currentSectionId,
    completedAt,
  };
}

/**
 * Compute statuses for sections, topics, and lessons based on user progress.
 * Status computation rules:
 * - Lesson: complete if before current, current if matches, locked if after
 * - Topic: completed if all lessons complete, active if has current lesson, locked if after current topic
 * - Section: complete if all topics completed, current if has active topic, locked if after current section
 */
export function computeCourseStructureStatuses(
  sections: Array<{
    id: string;
    course_id: string | null;
    name: string;
    description: string | null;
    section_order: number;
    created_at: string | null;
  }>,
  topics: Array<{
    id: string;
    section_id: string | null;
    name: string;
    description: string | null;
    order: number;
    created_at: string | null;
  }>,
  lessons: Array<{
    id: string;
    topic_id: string | null;
    name: string;
    lesson_type: string | null;
    order: number;
    created_at: string | null;
    label?: string | null;
    icon?: string | null;
  }>,
  progress: CourseProgressExtended
): SectionWithTopics[] {
  // If course is completed, everything is complete
  const isCourseCompleted = !!progress.completedAt;

  // Build lookup maps
  const topicsBySectionId = new Map<string, typeof topics>();
  for (const topic of topics) {
    if (topic.section_id) {
      const existing = topicsBySectionId.get(topic.section_id) ?? [];
      existing.push(topic);
      topicsBySectionId.set(topic.section_id, existing);
    }
  }

  const lessonsByTopicId = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    if (lesson.topic_id) {
      const existing = lessonsByTopicId.get(lesson.topic_id) ?? [];
      existing.push(lesson);
      lessonsByTopicId.set(lesson.topic_id, existing);
    }
  }

  // Find current section index
  let currentSectionIndex = sections.findIndex((s) => s.id === progress.currentSectionId);
  if (currentSectionIndex === -1 && !isCourseCompleted) {
    currentSectionIndex = 0; // Default to first section
  }

  return sections.map((section, sectionIndex): SectionWithTopics => {
    const sectionTopics = topicsBySectionId.get(section.id) ?? [];

    // Determine section status
    let sectionStatus: SectionStatus;
    if (isCourseCompleted) {
      sectionStatus = 'complete';
    } else if (sectionIndex < currentSectionIndex) {
      sectionStatus = 'complete';
    } else if (sectionIndex === currentSectionIndex) {
      sectionStatus = 'current';
    } else {
      sectionStatus = 'locked';
    }

    // Find current topic index within this section
    let currentTopicIndexInSection = sectionTopics.findIndex(
      (t) => t.id === progress.currentTopicId
    );
    if (currentTopicIndexInSection === -1 && sectionStatus === 'current') {
      currentTopicIndexInSection = 0; // Default to first topic in current section
    }

    const topicsWithLessons: TopicWithLessons[] = sectionTopics.map(
      (topic, topicIndex): TopicWithLessons => {
        const topicLessons = lessonsByTopicId.get(topic.id) ?? [];

        // Determine topic status
        let topicStatus: TopicStatus;
        if (isCourseCompleted || sectionStatus === 'complete') {
          topicStatus = 'completed';
        } else if (sectionStatus === 'locked') {
          topicStatus = 'locked';
        } else if (topicIndex < currentTopicIndexInSection) {
          topicStatus = 'completed';
        } else if (topicIndex === currentTopicIndexInSection) {
          topicStatus = 'active';
        } else {
          topicStatus = 'locked';
        }

        // Find current lesson index within this topic
        let currentLessonIndexInTopic = topicLessons.findIndex(
          (l) => l.id === progress.currentLessonId
        );
        if (currentLessonIndexInTopic === -1 && topicStatus === 'active') {
          currentLessonIndexInTopic = 0; // Default to first lesson in active topic
        }

        const lessonsWithStatus = topicLessons.map((lesson, lessonIndex) => {
          // Determine lesson status
          let lessonStatus: LessonStatus;
          if (isCourseCompleted || topicStatus === 'completed') {
            lessonStatus = 'complete';
          } else if (topicStatus === 'locked') {
            lessonStatus = 'locked';
          } else if (lessonIndex < currentLessonIndexInTopic) {
            lessonStatus = 'complete';
          } else if (lessonIndex === currentLessonIndexInTopic) {
            lessonStatus = 'current';
          } else {
            lessonStatus = 'locked';
          }

          return {
            id: lesson.id,
            topic_id: lesson.topic_id ?? '',
            name: lesson.name,
            lesson_type: (lesson.lesson_type ?? 'theory') as 'theory' | 'practice',
            order: lesson.order,
            status: lessonStatus,
            label: lesson.label ?? null,
            icon: lesson.icon ?? null,
            // Pacing is layered on afterwards by `applyPacingToStructure` (it depends
            // on what was completed *today*, which isn't part of course progress).
            pacing: 'none' as const,
          };
        });

        return {
          id: topic.id,
          section_id: topic.section_id ?? '',
          name: topic.name,
          description: topic.description,
          order: topic.order,
          created_at: topic.created_at ?? '',
          status: topicStatus,
          lessons: lessonsWithStatus,
        };
      }
    );

    return {
      id: section.id,
      course_id: section.course_id ?? '',
      name: section.name,
      description: section.description,
      section_order: section.section_order,
      created_at: section.created_at ?? '',
      status: sectionStatus,
      topics: topicsWithLessons,
    };
  });
}

/**
 * The last topic the user has actually opened — the latest one in course order with at
 * least one completed lesson.
 *
 * Subject of the dashboard's 'Latest topic' hero, and the topic the lesson list expands
 * on arrival while a pacing limit is in effect, so the card the hero names is the one
 * already open when the list loads.
 */
export function findLastOpenedTopic(
  sections: readonly SectionWithTopics[]
): TopicWithLessons | null {
  let last: TopicWithLessons | null = null;

  for (const section of sections) {
    for (const topic of section.topics) {
      if (topic.lessons.some((lesson) => lesson.status === 'complete')) {
        last = topic;
      }
    }
  }

  return last;
}

/** True when `lessonId` is already `'complete'` in the (cached) course structure. */
export function isLessonComplete(sections: SectionWithTopics[], lessonId: string): boolean {
  return sections.some((s) =>
    s.topics.some((t) => t.lessons.some((l) => l.id === lessonId && l.status === 'complete'))
  );
}

/**
 * Optimistically advance an already-computed course structure as if `completedLessonId`
 * had just been completed: that lesson becomes the last completed one and progress moves
 * to the next lesson in course order (or the whole course completes if it was the last).
 *
 * Reconstructs the raw section/topic/lesson arrays from the computed structure and reuses
 * {@link computeCourseStructureStatuses} so the optimistic result matches server display logic.
 * Returns the input unchanged if the lesson id is not present, or if that lesson is already
 * `'complete'` in the cached structure (a replay must not move the pointer back or
 * un-complete the course; the server's replay is a no-op too).
 */
export function advanceCourseStructureForCompletion(
  sections: SectionWithTopics[],
  completedLessonId: string
): SectionWithTopics[] {
  if (isLessonComplete(sections, completedLessonId)) {
    return sections; // Replay — no side effects.
  }

  // Reconstruct raw arrays (course order is preserved by the cached hierarchy).
  const rawSections = sections.map((s) => ({
    id: s.id,
    course_id: s.course_id ?? null,
    name: s.name,
    description: s.description,
    section_order: s.section_order,
    created_at: s.created_at ?? null,
  }));

  const rawTopics = sections.flatMap((s) =>
    s.topics.map((t) => ({
      id: t.id,
      section_id: t.section_id ?? null,
      name: t.name,
      description: t.description,
      order: t.order,
      created_at: t.created_at ?? null,
    }))
  );

  const rawLessons = sections.flatMap((s) =>
    s.topics.flatMap((t) =>
      t.lessons.map((l) => ({
        id: l.id,
        topic_id: l.topic_id ?? null,
        name: l.name,
        lesson_type: l.lesson_type,
        order: l.order,
        created_at: null as string | null,
        label: l.label,
        icon: l.icon,
      }))
    )
  );

  // Flattened lesson order == iteration order of the (already ordered) hierarchy.
  const orderedLessonIds = rawLessons.map((l) => l.id);
  const completedIndex = orderedLessonIds.indexOf(completedLessonId);
  if (completedIndex === -1) {
    return sections; // Unknown lesson — no-op.
  }

  const nextLessonId = orderedLessonIds[completedIndex + 1] ?? null;

  // No next lesson means the course is now complete.
  const progress: CourseProgressExtended = nextLessonId
    ? inferProgressFromLesson(nextLessonId, null, rawLessons, rawTopics)
    : {
        currentLessonId: null,
        currentTopicId: null,
        currentSectionId: null,
        completedAt: new Date().toISOString(),
      };

  return computeCourseStructureStatuses(rawSections, rawTopics, rawLessons, progress);
}
