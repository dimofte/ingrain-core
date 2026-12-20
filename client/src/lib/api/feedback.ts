import { apiFetch } from '@/lib/api/http';
import type { FeedbackCategoryId } from '@/constants/feedbackCategories';

export interface ReportScreenFeedbackParams {
  userId: string;
  screenId: string;
  lessonId: string;
  courseId: string;
  screenOrder: number;
  category: FeedbackCategoryId;
  comment?: string;
}

/**
 * Insert a screen feedback report. The comment is normalised to null when
 * blank so empty strings are not stored.
 */
export async function reportScreenFeedback(params: ReportScreenFeedbackParams): Promise<void> {
  const trimmed = params.comment?.trim();
  await apiFetch<void>('/v1/feedback', {
    method: 'POST',
    body: {
      screen_id: params.screenId,
      lesson_id: params.lessonId,
      course_id: params.courseId,
      screen_order: params.screenOrder,
      category: params.category,
      comment: trimmed && trimmed.length > 0 ? trimmed : null,
    },
  });
}
