import { apiFetch } from '@/lib/api/http';
import type { Lesson } from '@/types/lesson';
import type { Topic } from '@/types';
import type { Section, SectionWithTopics } from '@/types/section';
import {
  computeCourseStructureStatuses,
  inferProgressFromLesson,
} from '@/lib/utils/courseStructure';

/**
 * Fetch all topics for a section, ordered by order.
 * Note: Requires database migration to run first (topics table must exist)
 * @param sectionId - Section UUID
 * @returns Array of Topic records
 */
export const fetchTopicsForSection = async (sectionId: string): Promise<Topic[]> => {
  const { data } = await apiFetch<Topic[]>('/v1/topics', { query: { sectionId } });
  return data ?? [];
};

/**
 * Fetch all lessons for a topic, ordered by order.
 * Note: Requires database migration to run first (lessons.topic_id must exist)
 * @param topicId - Topic UUID
 * @returns Array of Lesson records (without status - status computed separately)
 */
export const fetchLessonsForTopic = async (topicId: string) => {
  const { data } = await apiFetch<Lesson[]>('/v1/lessons', { query: { topicId } });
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
  _userId: string,
  courseId: string
): Promise<Topic | null> => {
  // Get course progress
  const { data: progressData } = await apiFetch<
    { current_lesson_id: string | null; completed_at: string | null }[]
  >('/v1/me/course-progress', { query: { courseId } });

  const progress = progressData?.[0];
  if (!progress?.current_lesson_id) {
    return null;
  }

  // Fetch the lesson to get its topic_id
  const { data: lessons } = await apiFetch<{ topic_id: string | null }[]>('/v1/lessons', {
    query: { id: progress.current_lesson_id },
  });
  const topicId = lessons?.[0]?.topic_id;
  if (!topicId) {
    return null;
  }

  // Fetch the topic (empty result is expected for new users)
  const { data: topics } = await apiFetch<Topic[]>('/v1/topics', { query: { id: topicId } });
  return topics?.[0] ?? null;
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
  const { data: sections } = await apiFetch<Section[]>('/v1/sections', { query: { courseId } });

  if (!sections || sections.length === 0) {
    return [];
  }

  const sectionIds = sections.map((s) => s.id);

  // Fetch all topics for these sections
  const { data: topics } = await apiFetch<Topic[]>('/v1/topics', {
    query: { sectionIds: sectionIds.join(',') },
  });

  const topicIds = (topics ?? []).map((t) => t.id);

  // Fetch all lessons for these topics (empty topicIds is valid: server returns [])
  const { data: lessons } = await apiFetch<Lesson[]>('/v1/lessons', {
    query: { topicIds: topicIds.join(',') },
  });

  // Fetch user progress
  const { data: progressData } = await apiFetch<
    { current_lesson_id: string | null; completed_at: string | null }[]
  >('/v1/me/course-progress', { query: { courseId } });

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
