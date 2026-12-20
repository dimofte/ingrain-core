/**
 * Categories shown in the lesson screen "Report a problem" sheet.
 *
 * The stored value is the stable `id` (e.g. 'confusing') so labels can change
 * without breaking existing rows. Labels are i18n keys resolved at render time.
 * To change the list, edit this array (and the matching keys in en.ts).
 */
export type FeedbackCategoryId = 'confusing' | 'typo' | 'wrong_answer' | 'too_hard' | 'other';

export interface FeedbackCategory {
  id: FeedbackCategoryId;
  labelKey: string;
}

export const FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  { id: 'confusing', labelKey: 'lesson.feedback.category.confusing' },
  { id: 'typo', labelKey: 'lesson.feedback.category.typo' },
  { id: 'wrong_answer', labelKey: 'lesson.feedback.category.wrongAnswer' },
  { id: 'too_hard', labelKey: 'lesson.feedback.category.tooHard' },
  { id: 'other', labelKey: 'lesson.feedback.category.other' },
] as const;

/** Selecting this category requires a comment (otherwise there is no signal). */
export const CATEGORY_REQUIRING_COMMENT: FeedbackCategoryId = 'other';

/**
 * Whether the feedback form is submittable: a category must be chosen, and
 * "other" additionally requires a non-empty comment.
 */
export function isFeedbackValid(categoryId: FeedbackCategoryId | null, comment: string): boolean {
  if (!categoryId) return false;
  if (categoryId === CATEGORY_REQUIRING_COMMENT && comment.trim().length === 0) {
    return false;
  }
  return true;
}
