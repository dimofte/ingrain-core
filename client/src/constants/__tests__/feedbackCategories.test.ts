import {
  FEEDBACK_CATEGORIES,
  CATEGORY_REQUIRING_COMMENT,
  isFeedbackValid,
} from '../feedbackCategories';

describe('feedbackCategories', () => {
  it('exposes the five categories with stable ids and i18n label keys', () => {
    expect(FEEDBACK_CATEGORIES.map((c) => c.id)).toEqual([
      'confusing',
      'typo',
      'wrong_answer',
      'too_hard',
      'other',
    ]);
    for (const c of FEEDBACK_CATEGORIES) {
      expect(c.labelKey).toMatch(/^lesson\.feedback\.category\./);
    }
  });

  it('is invalid when no category is selected', () => {
    expect(isFeedbackValid(null, '')).toBe(false);
    expect(isFeedbackValid(null, 'some text')).toBe(false);
  });

  it('is valid for a normal category regardless of comment', () => {
    expect(isFeedbackValid('confusing', '')).toBe(true);
    expect(isFeedbackValid('typo', 'optional note')).toBe(true);
  });

  it('requires a non-empty comment when category is "other"', () => {
    expect(CATEGORY_REQUIRING_COMMENT).toBe('other');
    expect(isFeedbackValid('other', '')).toBe(false);
    expect(isFeedbackValid('other', '   ')).toBe(false);
    expect(isFeedbackValid('other', 'it was confusing')).toBe(true);
  });
});
