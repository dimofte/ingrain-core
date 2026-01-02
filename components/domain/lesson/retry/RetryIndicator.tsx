import { Stack, Text } from 'tamagui';
import { useTranslation } from 'react-i18next';

interface RetryIndicatorProps {
  /** Type of retry/review for appropriate label */
  type: 'same-lesson' | 'cross-lesson';
}

/**
 * Visual indicator shown during retry/review exercises.
 *
 * - same-lesson: "Let's try this again" - shown at lesson end for failed exercises
 * - cross-lesson: "Recap past mistake" - shown for exercises from previous lessons
 *
 * Positioned below the progress header.
 *
 * @see specs/adaptive-repetition-queue/spec.md FR-002, FR-011
 */
export function RetryIndicator({ type }: RetryIndicatorProps) {
  const { t } = useTranslation();

  const label =
    type === 'same-lesson'
      ? t('lesson.retryIndicator.sameLessonLabel', "Let's try this again")
      : t('lesson.retryIndicator.crossLessonLabel', 'Recap past mistake');

  return (
    <Stack
      alignItems="center"
      marginBottom="$3"
      paddingVertical="$2"
      accessibilityLabel={label}
      accessibilityRole="text"
      data-testid="retry-indicator">
      <Text
        fontSize={13}
        fontWeight="500"
        color="$primary"
        textAlign="center"
        data-testid="retry-indicator-label">
        {label}
      </Text>
    </Stack>
  );
}
