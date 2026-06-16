import { supabase } from '@/lib/supabase';
import type { Topic } from '@/types';
import type { SectionWithTopics } from '@/types/section';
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
