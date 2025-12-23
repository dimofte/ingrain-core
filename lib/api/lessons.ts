import { supabase } from '@/lib/supabase';
import type { Lesson } from '@/types/lesson';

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
