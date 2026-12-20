import { useMutation } from '@tanstack/react-query';
import { reportScreenFeedback, type ReportScreenFeedbackParams } from '@/lib/api/feedback';

/**
 * Mutation to submit screen feedback. Plain mutation, consistent with
 * useRecordMistake / useCompleteLesson. No cache invalidation — there are no
 * feedback reads.
 */
export function useReportFeedback() {
  return useMutation({
    mutationFn: (params: ReportScreenFeedbackParams) => reportScreenFeedback(params),
  });
}
