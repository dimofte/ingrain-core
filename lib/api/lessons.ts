import { supabase } from '@/lib/supabase';
import type { Lesson } from '@/types/lesson';
import type { TypedScreen, ScreenRow } from '@/types/screen';
import { parseScreen } from '@/types/screen';

/**
 * Fetch all lessons for a course via topics.
 * Lessons are now organized: Section → Topic → Lesson
 * @param courseId - Course UUID
 * @returns Array of lessons sorted by section_order, topic.order, lesson.order
 */
export const fetchLessonsForCourse = async (courseId: string): Promise<Lesson[]> => {
  // Fetch sections for course
  const { data: sections, error: sectionError } = await supabase
    .from('sections')
    .select('id, section_order')
    .eq('course_id', courseId)
    .order('section_order', { ascending: true });

  if (sectionError) {
    throw sectionError;
  }

  if (!sections || sections.length === 0) {
    return [];
  }

  const sectionIds = sections.map((s) => s.id);
  const sectionOrderById = new Map(sections.map((s) => [s.id, s.section_order ?? 0]));

  // Fetch topics for these sections
  const { data: topics, error: topicsError } = await supabase
    .from('topics')
    .select('id, section_id, order')
    .in('section_id', sectionIds)
    .order('order', { ascending: true });

  if (topicsError) {
    throw topicsError;
  }

  if (!topics || topics.length === 0) {
    return [];
  }

  const topicIds = topics.map((t) => t.id);
  const topicOrderById = new Map(topics.map((t) => [t.id, t.order ?? 0]));
  const topicSectionById = new Map(topics.map((t) => [t.id, t.section_id]));

  // Fetch lessons for these topics
  const { data: lessons, error: lessonsError } = await supabase
    .from('lessons')
    .select('*')
    .in('topic_id', topicIds)
    .order('order', { ascending: true });

  if (lessonsError) {
    throw lessonsError;
  }

  // Sort lessons by section order → topic order → lesson order
  return (
    (lessons as Lesson[] | null | undefined)?.sort((a, b) => {
      const sectionIdA = topicSectionById.get(a.topic_id ?? '') ?? '';
      const sectionIdB = topicSectionById.get(b.topic_id ?? '') ?? '';

      const sectionDelta =
        (sectionOrderById.get(sectionIdA) ?? 0) - (sectionOrderById.get(sectionIdB) ?? 0);

      if (sectionDelta !== 0) {
        return sectionDelta;
      }

      const topicDelta =
        (topicOrderById.get(a.topic_id ?? '') ?? 0) - (topicOrderById.get(b.topic_id ?? '') ?? 0);

      if (topicDelta !== 0) {
        return topicDelta;
      }

      return (a.order ?? 0) - (b.order ?? 0);
    }) ?? []
  );
};

/**
 * Fetch all screens for a lesson, ordered by screen_order.
 * Returns typed screens with parsed JSONB content.
 */
export const fetchScreensForLesson = async (lessonId: string): Promise<TypedScreen[]> => {
  const { data, error } = await supabase
    .from('screens')
    .select('*')
    .eq('lesson_id', lessonId)
    .order('screen_order', { ascending: true });

  if (error) {
    throw error;
  }

  const rows = (data as ScreenRow[] | null) ?? [];

  // Parse each row, filtering out any with invalid screen_type
  const screens: TypedScreen[] = [];
  for (const row of rows) {
    try {
      screens.push(parseScreen(row));
    } catch (e) {
      // Log malformed screen and skip (per FR edge case handling)
      console.error(`Skipping screen ${row.id} with invalid type: ${row.screen_type}`, e);
    }
  }

  return screens;
};

/**
 * Complete a lesson and record the active day.
 * Uses RPC to ensure client's local date is used for active day tracking (FR-012).
 *
 * @param userId - User completing the lesson
 * @param lessonId - Lesson being completed
 * @param localDate - Client's local date (YYYY-MM-DD format)
 */
export const completeLesson = async (
  userId: string,
  lessonId: string,
  localDate: string
): Promise<void> => {
  const { error } = await supabase.rpc('complete_lesson', {
    p_user_id: userId,
    p_lesson_id: lessonId,
    p_local_date: localDate,
  });

  if (error) {
    throw error;
  }
};
