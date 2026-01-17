import { supabase } from '@/lib/supabase';
import type { Topic, TopicWithLessons, TopicStatus, LessonStatus } from '@/types';
import type { SectionWithTopics, SectionStatus } from '@/types/section';

// Extended progress type for status computation
type CourseProgressExtended = {
  currentLessonId: string | null;
  currentTopicId: string | null;
  currentSectionId: string | null;
  completedAt: string | null;
};

/**
 * Fetch all topics for a section, ordered by order.
 * Note: Requires database migration to run first (topics table must exist)
 * @param sectionId - Section UUID
 * @returns Array of Topic records
 */
export const fetchTopicsForSection = async (sectionId: string): Promise<Topic[]> => {
  const { data, error } = await supabase
    .from('topics')
    .select('*')
    .eq('section_id', sectionId)
    .order('order', { ascending: true });

  if (error) {
    throw error;
  }

  return (data as Topic[] | null) ?? [];
};

/**
 * Fetch all lessons for a topic, ordered by order.
 * Note: Requires database migration to run first (lessons.topic_id must exist)
 * @param topicId - Topic UUID
 * @returns Array of Lesson records (without status - status computed separately)
 */
export const fetchLessonsForTopic = async (topicId: string) => {
  const { data, error } = await supabase
    .from('lessons')
    .select('*')
    .eq('topic_id', topicId)
    .order('order', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
};

/**
 * Fetch the current topic for a user in a course.
 * Used for dashboard hero card.
 * Note: Requires database migration to run first.
 * @param userId - User UUID
 * @param courseId - Course UUID
 * @returns Topic or null
 */
export const fetchCurrentTopic = async (
  userId: string,
  courseId: string
): Promise<Topic | null> => {
  // Get course progress
  const { data: progressData, error: progressError } = await supabase
    .from('user_course_progress')
    .select('current_lesson_id, completed_at')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .limit(1);

  if (progressError) {
    throw progressError;
  }

  const progress = progressData?.[0];
  if (!progress?.current_lesson_id) {
    return null;
  }

  // Fetch the lesson to get its topic_id
  const { data: lesson, error: lessonError } = await supabase
    .from('lessons')
    .select('topic_id')
    .eq('id', progress.current_lesson_id)
    .single();

  if (lessonError || !lesson?.topic_id) {
    return null;
  }

  // Fetch the topic
  const { data: topic, error: topicError } = await supabase
    .from('topics')
    .select('*')
    .eq('id', lesson.topic_id)
    .single();

  if (topicError) {
    // Not found is expected for new users
    if (topicError.code === 'PGRST116') {
      return null;
    }
    throw topicError;
  }

  return topic as Topic;
};

/**
 * Fetch complete course structure with sections, topics, and lessons.
 * Includes status computation based on user progress.
 * Note: Requires database migration to run first.
 * @param courseId - Course UUID
 * @param userId - User UUID (for progress computation)
 * @returns Array of SectionWithTopics (full hierarchy)
 */
export const fetchCourseStructure = async (
  courseId: string,
  userId: string
): Promise<SectionWithTopics[]> => {
  // Fetch sections
  const { data: sections, error: sectionsError } = await supabase
    .from('sections')
    .select('*')
    .eq('course_id', courseId)
    .order('section_order', { ascending: true });

  if (sectionsError) {
    throw sectionsError;
  }

  if (!sections || sections.length === 0) {
    return [];
  }

  const sectionIds = sections.map((s) => s.id);

  // Fetch all topics for these sections
  const { data: topics, error: topicsError } = await supabase
    .from('topics')
    .select('*')
    .in('section_id', sectionIds)
    .order('order', { ascending: true });

  if (topicsError) {
    throw topicsError;
  }

  const topicIds = (topics ?? []).map((t) => t.id);

  // Fetch all lessons for these topics
  const { data: lessons, error: lessonsError } = await supabase
    .from('lessons')
    .select('*')
    .in('topic_id', topicIds)
    .order('order', { ascending: true });

  if (lessonsError) {
    throw lessonsError;
  }

  // Fetch user progress
  const { data: progressData, error: progressError } = await supabase
    .from('user_course_progress')
    .select('current_lesson_id, completed_at')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .limit(1);

  if (progressError) {
    throw progressError;
  }

  const progressRow = progressData?.[0];

  // Infer current topic and section from current lesson
  const progress = inferProgressFromLesson(
    progressRow?.current_lesson_id ?? null,
    progressRow?.completed_at ?? null,
    lessons ?? [],
    topics ?? []
  );

  // Compute statuses and build hierarchy
  return computeCourseStructureStatuses(sections, topics ?? [], lessons ?? [], progress);
};

/**
 * Infer current topic and section IDs from current lesson ID.
 * This is needed until the database migration adds current_topic_id and current_section_id columns.
 */
function inferProgressFromLesson(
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
function computeCourseStructureStatuses(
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
