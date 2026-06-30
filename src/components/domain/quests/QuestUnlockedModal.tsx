import { useTranslation } from 'react-i18next';
import { Button, Stack, Text, YStack } from 'tamagui';
import { Sprout } from '@tamagui/lucide-icons';

interface QuestUnlockedModalProps {
  visible: boolean;
  questCount: number;
  onView: () => void;
  onDismiss: () => void;
}

/**
 * Post-lesson modal announcing newly unlocked skill practice (quests).
 * Centered card over a tappable backdrop (ExitConfirmationSheet-style custom
 * overlay — no sheet library exists in this repo). Purely presentational.
 */
export function QuestUnlockedModal({
  visible,
  questCount,
  onView,
  onDismiss,
}: QuestUnlockedModalProps) {
  const { t } = useTranslation();

  if (!visible) return null;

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
        onPress={onDismiss}
        cursor="pointer"
        accessibilityLabel={t('quests.unlocked.dismiss', 'Not now')}
        {...{ 'data-testid': 'quest-unlocked-overlay' }}
      />

      {/* Centered card */}
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        alignItems="center"
        justifyContent="center"
        padding="$5"
        pointerEvents="box-none">
        <YStack
          width="100%"
          maxWidth={400}
          backgroundColor="$surface"
          borderRadius="$6"
          padding="$5"
          gap="$4"
          alignItems="center"
          shadowColor="$textPrimary"
          shadowOpacity={0.15}
          shadowRadius={20}
          shadowOffset={{ width: 0, height: 4 }}
          testID="quest-unlocked-modal"
          {...{ 'data-testid': 'quest-unlocked-modal' }}>
          <Stack
            width={56}
            height={56}
            borderRadius={999}
            alignItems="center"
            justifyContent="center"
            backgroundColor="$successBg">
            <Sprout size={28} color="$success" strokeWidth={2} />
          </Stack>

          <Text
            fontFamily="$heading"
            fontSize={20}
            fontWeight="600"
            color="$color"
            textAlign="center">
            {t('quests.unlocked.title', 'Skill practice available')}
          </Text>

          <Text
            fontFamily="$body"
            fontSize={14}
            color="$textMuted"
            textAlign="center"
            lineHeight={20}>
            {t('quests.unlocked.subtitle', {
              count: questCount,
              defaultValue: '{{count}} new practice ready to try in real life.',
            })}
          </Text>

          <YStack width="100%" gap="$3">
            <Button
              minHeight={44}
              backgroundColor="$primary"
              color="white"
              fontFamily="$body"
              fontWeight="600"
              fontSize={15}
              borderRadius="$3"
              onPress={onView}
              hoverStyle={{ backgroundColor: '$primaryDark' }}
              pressStyle={{ backgroundColor: '$primaryDark' }}
              accessibilityLabel={t('quests.unlocked.view', 'Check it out')}
              testID="quest-unlocked-view"
              {...{ 'data-testid': 'quest-unlocked-view' }}>
              {t('quests.unlocked.view', 'Check it out')}
            </Button>

            <Button
              minHeight={44}
              backgroundColor="transparent"
              color="$textMuted"
              fontFamily="$body"
              fontWeight="600"
              fontSize={15}
              borderRadius="$3"
              onPress={onDismiss}
              hoverStyle={{ backgroundColor: '$borderLight' }}
              pressStyle={{ backgroundColor: '$borderLight' }}
              accessibilityLabel={t('quests.unlocked.dismiss', 'Not now')}
              testID="quest-unlocked-dismiss"
              {...{ 'data-testid': 'quest-unlocked-dismiss' }}>
              {t('quests.unlocked.dismiss', 'Not now')}
            </Button>
          </YStack>
        </YStack>
      </Stack>
    </>
  );
}
