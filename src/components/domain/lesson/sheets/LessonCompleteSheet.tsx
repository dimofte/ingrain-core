import { useTranslation } from 'react-i18next';
import { Button, Stack, Text, XStack } from 'tamagui';
import { Sprout } from '@tamagui/lucide-icons';
import { BottomSheet } from '@/components/ui';

interface LessonCompleteSheetProps {
  /** Number of real-world quests this lesson just unlocked (0 = none). */
  questCount: number;
  /** Primary action — continue with lessons. */
  onContinueLearning: () => void;
  /** Secondary action (quests unlocked) — open the Daily Practice catalog. */
  onSeePractice: () => void;
  /** Secondary action (no quests unlocked) — go to the dashboard. */
  onGoToDashboard: () => void;
  /**
   * Drop the "Continue learning" primary — the next lesson is a primer the user has
   * reached their daily limit on. The secondary is promoted to the only action, so
   * the sheet still points somewhere. Copy is deliberately unchanged: the lesson list
   * explains the pacing, this sheet just stops offering the thing that's held.
   */
  hideContinue?: boolean;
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
  onGoToDashboard,
  hideContinue = false,
}: LessonCompleteSheetProps) {
  const { t } = useTranslation();
  const unlocked = questCount > 0;

  const title = unlocked
    ? t('quests.lessonComplete.titleUnlocked', 'Ready to try this for real?')
    : t('quests.lessonComplete.titleNone', 'Lesson complete');
  const subtitle = unlocked
    ? t('quests.lessonComplete.subtitleUnlocked', {
        count: questCount,
        defaultValue: 'You just unlocked {{count}} real-world practices. Small reps, real change.',
      })
    : t('quests.lessonComplete.subtitleNone', 'Nice work — keep the momentum going.');

  return (
    <BottomSheet
      onDismiss={onContinueLearning}
      backdropTestID="lesson-complete-overlay"
      backdropA11yLabel="Dismiss"
      backgroundColor="$background"
      padding="$5"
      paddingBottom="$6"
      gap="$3"
      testID="lesson-complete-sheet"
      data-testid="lesson-complete-sheet">
      <Text
        fontFamily="$heading"
        fontSize={20}
        fontWeight="600"
        color="$textPrimary"
        textAlign="center"
        data-testid="lesson-complete-title">
        {title}
      </Text>
      {/* Subtitle. When quests were unlocked, the small plant icon (same as the
            dashboard's Daily Practice) sits inline with the celebratory copy. */}
      <XStack alignItems="flex-start" justifyContent="center" gap="$2" marginBottom="$2">
        {unlocked && (
          <Stack marginTop={2}>
            <Sprout size={18} color="$success" />
          </Stack>
        )}
        <Text
          fontFamily="$body"
          fontSize={14}
          color="$textMuted"
          textAlign="center"
          lineHeight={20}
          flexShrink={1}>
          {subtitle}
        </Text>
      </XStack>

      {/* Primary: continue learning — absent when the day's primer budget is spent */}
      {!hideContinue && (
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
      )}

      {/* Daily practice when quests unlocked, otherwise dashboard. Takes the primary
          styling when it is the only action left. */}
      <Button
        backgroundColor={hideContinue ? '$primary' : 'transparent'}
        color={hideContinue ? 'white' : '$primary'}
        fontSize={15}
        fontWeight="600"
        fontFamily="$body"
        paddingVertical="$4"
        borderRadius="$3"
        borderWidth={hideContinue ? 0 : 1.5}
        borderColor="$primary"
        onPress={unlocked ? onSeePractice : onGoToDashboard}
        hoverStyle={{ backgroundColor: hideContinue ? '$primaryDark' : '$primaryBg' }}
        pressStyle={{ backgroundColor: hideContinue ? '$primaryDark' : '$primaryBg' }}
        testID={unlocked ? 'lesson-complete-practice' : 'lesson-complete-dashboard'}
        data-testid={unlocked ? 'lesson-complete-practice' : 'lesson-complete-dashboard'}>
        {unlocked
          ? t('quests.lessonComplete.seePractice', 'See practice')
          : t('quests.lessonComplete.dashboard', 'Back to dashboard')}
      </Button>
    </BottomSheet>
  );
}
