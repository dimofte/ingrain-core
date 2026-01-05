import { supabase } from '@/lib/supabase';
import type { Lesson } from '@/types/lesson';
import type { TypedScreen, ScreenRow } from '@/types/screen';
import { parseScreen } from '@/types/screen';

type SectionRow = {
  id: string;
  section_order: number | null;
};

export type LessonProgressRow = {
  lesson_id: string;
  is_completed: boolean | null;
  completed_at: string | null;
};

const getSectionOrder = (sectionOrderById: Map<string, number>, sectionId: string | null) =>
  sectionId ? (sectionOrderById.get(sectionId) ?? 0) : 0;

export const fetchLessonsForCourse = async (courseId: string): Promise<Lesson[]> => {
  const { data: sections, error: sectionError } = await supabase
    .from('sections')
    .select('id, section_order')
    .eq('course_id', courseId);

  if (sectionError) {
    throw sectionError;
  }

  const sectionRows = (sections as SectionRow[] | null) ?? [];
  const sectionIds = sectionRows.map((section) => section.id);

  if (!sectionIds.length) {
    return [];
  }

  const sectionOrderById = new Map(
    sectionRows.map((section) => [section.id, section.section_order ?? 0])
  );

  const { data: lessons, error: lessonsError } = await supabase
    .from('lessons')
    .select('*')
    .in('section_id', sectionIds)
    .order('lesson_order', { ascending: true });

  if (lessonsError) {
    throw lessonsError;
  }

  return (
    (lessons as Lesson[] | null | undefined)?.sort((a, b) => {
      const sectionDelta =
        getSectionOrder(sectionOrderById, a.section_id) -
        getSectionOrder(sectionOrderById, b.section_id);

      if (sectionDelta !== 0) {
        return sectionDelta;
      }

      return a.lesson_order - b.lesson_order;
    }) ?? []
  );
};

export const fetchLessonProgress = async (
  userId: string,
  lessonIds: string[]
): Promise<LessonProgressRow[]> => {
  if (!lessonIds.length) {
    return [];
  }

  const { data, error } = await supabase
    .from('user_lesson_progress')
    .select('lesson_id, is_completed, completed_at')
    .eq('user_id', userId)
    .eq('is_completed', true)
    .in('lesson_id', lessonIds);

  if (error) {
    throw error;
  }

  return (data as LessonProgressRow[] | null) ?? [];
};

export const fetchCompletedLessonIds = async (
  userId: string,
  lessonIds: string[]
): Promise<Set<string>> => {
  const progress = await fetchLessonProgress(userId, lessonIds);

  const completedIds = progress
    .filter((record) => record.is_completed)
    .map((record) => record.lesson_id);

  return new Set(completedIds);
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
