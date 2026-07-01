import { useTranslation } from 'react-i18next';
import { Button, Stack, Text, XStack } from 'tamagui';
import { Sprout } from '@tamagui/lucide-icons';

interface LessonCompleteSheetProps {
  /** Number of real-world quests this lesson just unlocked (0 = none). */
  questCount: number;
  /** Primary action — continue with lessons. */
  onContinueLearning: () => void;
  /** Secondary action — open the Daily Practice catalog. */
  onSeePractice: () => void;
}

/**
 * Bottom sheet shown after finishing a lesson. Copy adapts to whether the lesson
 * unlocked new real-world practice (quests): celebratory when it did, neutral
 * otherwise. Same custom backdrop + bottom-sheet pattern as ExitConfirmationSheet.
 */
export function LessonCompleteSheet({
  questCount,
  onContinueLearning,
  onSeePractice,
}: LessonCompleteSheetProps) {
  const { t } = useTranslation();
  const unlocked = questCount > 0;

  const title = unlocked
    ? t('quests.lessonComplete.titleUnlocked', 'Ready to try this for real?')
    : t('quests.lessonComplete.titleNone', 'Lesson complete');
  const subtitle = unlocked
    ? t('quests.lessonComplete.subtitleUnlocked', {
        count: questCount,
        defaultValue:
          'You just unlocked {{count}} real-world practices. Small reps, real change.',
      })
    : t('quests.lessonComplete.subtitleNone', 'Nice work — keep the momentum going.');

  return (
    <>
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        backgroundColor="rgba(0, 0, 0, 0.4)"
        onPress={onContinueLearning}
        cursor="pointer"
        accessibilityLabel="Dismiss"
        data-testid="lesson-complete-overlay"
      />

      <Stack
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        backgroundColor="$background"
        padding="$5"
        paddingBottom="$6"
        borderTopLeftRadius="$6"
        borderTopRightRadius="$6"
        shadowColor="$textPrimary"
        shadowOpacity={0.15}
        shadowRadius={20}
        shadowOffset={{ width: 0, height: -4 }}
        gap="$3"
        testID="lesson-complete-sheet"
        data-testid="lesson-complete-sheet">
        {unlocked && (
          <XStack alignItems="center" justifyContent="center">
            <Stack
              width={44}
              height={44}
              borderRadius={999}
              alignItems="center"
              justifyContent="center"
              backgroundColor="$successBg">
              <Sprout size={24} color="$success" />
            </Stack>
          </XStack>
        )}

        <Text
          fontFamily="$heading"
          fontSize={20}
          fontWeight="600"
          color="$textPrimary"
          textAlign="center"
          data-testid="lesson-complete-title">
          {title}
        </Text>
        <Text
          fontFamily="$body"
          fontSize={14}
          color="$textMuted"
          textAlign="center"
          lineHeight={20}
          marginBottom="$2">
          {subtitle}
        </Text>

        {/* Primary: continue learning */}
        <Button
          backgroundColor="$primary"
          color="white"
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          onPress={onContinueLearning}
          hoverStyle={{ backgroundColor: '$primaryDark' }}
          pressStyle={{ backgroundColor: '$primaryDark' }}
          testID="lesson-complete-continue"
          data-testid="lesson-complete-continue">
          {t('quests.lessonComplete.continue', 'Continue learning')}
        </Button>

        {/* Secondary: see practice */}
        <Button
          backgroundColor="transparent"
          color="$primary"
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          borderWidth={1.5}
          borderColor="$primary"
          onPress={onSeePractice}
          hoverStyle={{ backgroundColor: '$primaryBg' }}
          pressStyle={{ backgroundColor: '$primaryBg' }}
          testID="lesson-complete-practice"
          data-testid="lesson-complete-practice">
          {t('quests.lessonComplete.seePractice', 'See practice')}
        </Button>
      </Stack>
    </>
  );
}
