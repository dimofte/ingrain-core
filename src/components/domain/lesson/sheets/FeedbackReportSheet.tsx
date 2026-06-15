import { useState } from 'react';
import { Check, X } from '@tamagui/lucide-icons';
import { Button, Stack, Text, TextArea, XStack } from 'tamagui';
import { useTranslation } from 'react-i18next';

import { COURSE_ID } from '@/constants/courses';
import {
  FEEDBACK_CATEGORIES,
  isFeedbackValid,
  type FeedbackCategoryId,
} from '@/constants/feedbackCategories';
import { useReportFeedback } from '@/hooks/useReportFeedback';
import { useAuthStore } from '@/stores/useAuthStore';
import { useFeedbackSheetStore } from '@/stores/useFeedbackSheetStore';

const THANKS_AUTO_CLOSE_MS = 1200;

/**
 * Bottom sheet for reporting a problem with the current lesson screen.
 * Single-select category chips + optional comment ("Other" requires a comment).
 * Rendered once by LessonPlayer when the feedback store is open.
 */
export function FeedbackReportSheet() {
  const { t } = useTranslation();
  const close = useFeedbackSheetStore((s) => s.close);
  const screenContext = useFeedbackSheetStore((s) => s.screenContext);
  const userId = useAuthStore((s) => s.user?.id);
  const { mutate, isPending } = useReportFeedback();

  const [category, setCategory] = useState<FeedbackCategoryId | null>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const valid = isFeedbackValid(category, comment);

  const handleSend = () => {
    if (!valid || !category || !screenContext || !userId) return;
    mutate({
      userId,
      screenId: screenContext.screenId,
      lessonId: screenContext.lessonId,
      courseId: COURSE_ID,
      screenOrder: screenContext.screenOrder,
      category,
      comment,
    });
    // Optimistic, fire-and-forget: show thanks and auto-close.
    setSubmitted(true);
    setTimeout(close, THANKS_AUTO_CLOSE_MS);
  };

  return (
    <>
      {/* Backdrop — tap dismisses */}
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        backgroundColor="rgba(0, 0, 0, 0.4)"
        onPress={close}
        cursor="pointer"
        accessibilityLabel={t('lesson.feedback.closeA11yLabel')}
        data-testid="feedback-sheet-overlay"
      />

      {/* Sheet */}
      <Stack
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        backgroundColor="$surface"
        padding="$5"
        paddingBottom="$6"
        borderTopLeftRadius="$6"
        borderTopRightRadius="$6"
        shadowColor="$textPrimary"
        shadowOpacity={0.15}
        shadowRadius={20}
        shadowOffset={{ width: 0, height: -4 }}
        gap="$3"
        data-testid="feedback-report-sheet">
        {submitted ? (
          <XStack gap="$3" alignItems="center" paddingVertical="$3" data-testid="feedback-thanks">
            <Check size={20} color="$success" strokeWidth={2.5} />
            <Text fontFamily="$body" fontSize={15} color="$textPrimary">
              {t('lesson.feedback.thanks')}
            </Text>
          </XStack>
        ) : (
          <>
            {/* Title + close */}
            <XStack alignItems="flex-start" justifyContent="space-between">
              <Text
                fontFamily="$heading"
                fontSize={18}
                fontWeight="600"
                color="$textPrimary"
                data-testid="feedback-sheet-title">
                {t('lesson.feedback.title')}
              </Text>
              <Stack
                width={28}
                height={28}
                alignItems="center"
                justifyContent="center"
                onPress={close}
                cursor="pointer"
                borderRadius="$2"
                hoverStyle={{ backgroundColor: '$background' }}
                pressStyle={{ backgroundColor: '$background' }}
                accessibilityLabel={t('lesson.feedback.closeA11yLabel')}
                accessibilityRole="button"
                data-testid="feedback-close-button">
                <X size={18} color="$textTertiary" />
              </Stack>
            </XStack>

            <Text fontFamily="$body" fontSize={13} color="$textSecondary">
              {t('lesson.feedback.subtitle')}
            </Text>

            {/* Single-select category chips */}
            <XStack flexWrap="wrap" gap="$2">
              {FEEDBACK_CATEGORIES.map((c) => {
                const selected = category === c.id;
                return (
                  <Stack
                    key={c.id}
                    onPress={() => setCategory(c.id)}
                    cursor="pointer"
                    paddingVertical="$2"
                    paddingHorizontal="$3"
                    borderRadius={999}
                    borderWidth={1.5}
                    borderColor={selected ? '$primary' : '$border'}
                    backgroundColor={selected ? '$primaryBg' : '$surface'}
                    accessibilityRole="button"
                    data-testid={`feedback-category-${c.id}`}
                    data-selected={selected ? 'true' : 'false'}>
                    <Text
                      fontFamily="$body"
                      fontSize={13}
                      fontWeight={selected ? '600' : '400'}
                      color={selected ? '$primaryDark' : '$textSecondary'}>
                      {t(c.labelKey)}
                    </Text>
                  </Stack>
                );
              })}
            </XStack>

            {/* Optional comment */}
            <TextArea
              value={comment}
              onChangeText={setComment}
              placeholder={t('lesson.feedback.commentPlaceholder')}
              backgroundColor="$background"
              borderColor="$border"
              color="$textPrimary"
              placeholderTextColor="$textTertiary"
              fontFamily="$body"
              fontSize={14}
              minHeight={72}
              data-testid="feedback-comment-input"
            />

            {/* Send */}
            <Button
              backgroundColor={valid ? '$primary' : '$border'}
              color={valid ? 'white' : '$textTertiary'}
              fontSize={15}
              fontWeight="600"
              fontFamily="$body"
              paddingVertical="$4"
              borderRadius="$3"
              disabled={!valid || isPending}
              onPress={handleSend}
              hoverStyle={{ backgroundColor: valid ? '$primaryDark' : '$border' }}
              pressStyle={{ backgroundColor: valid ? '$primaryDark' : '$border' }}
              data-testid="feedback-send-button">
              {t('lesson.feedback.submit')}
            </Button>
          </>
        )}
      </Stack>
    </>
  );
}
