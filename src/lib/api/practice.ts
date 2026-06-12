import { supabase } from '@/lib/supabase';
import type { PracticeItem } from '@/types/dashboard';

type PracticeRow = {
  practice_id: string;
  today_practice: number | null;
  practice:
    | {
        id: string;
        title: string;
        description: string | null;
      }
    | {
        id: string;
        title: string;
        description: string | null;
      }[]
    | null;
};

const normalizePractice = (practice: PracticeRow['practice']) =>
  Array.isArray(practice) ? practice[0] : practice;

export async function fetchCurrentPractice(userId: string): Promise<PracticeItem | null> {
  const { data, error } = await supabase
    .from('user_practice')
    .select('practice_id, today_practice, practice:practice_options(id, title, description)')
    .eq('user_id', userId)
    .eq('is_active', true)
    .limit(1);

  if (error) {
    throw error;
  }

  const row = (data as PracticeRow[] | null)?.[0];
  if (!row) {
    return null;
  }

  const practice = normalizePractice(row.practice);
  if (!practice) {
    return null;
  }

  return {
    id: practice.id,
    title: practice.title,
    description: practice.description,
    practiceCount: row.today_practice ?? 0,
  };
}
