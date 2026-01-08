import { useTranslation } from 'react-i18next';
import { Text, YStack } from 'tamagui';

interface WelcomeSectionProps {
  testID?: string;
}

/**
 * Welcome section for first-time users (Day 1 onboarding).
 * Displays a greeting with wave emoji and motivational message.
 *
 * @see docs/design/design.html - Onboarding (Day 1) mockup
 * @see specs/archive/003-onboarding-design-fixes/spec.md - FR-003
 */
export function WelcomeSection({ testID }: WelcomeSectionProps) {
  const { t } = useTranslation();

  return (
    <YStack
      alignItems="center"
      paddingVertical="$2"
      testID={testID}
      data-testid={testID}>
      <Text fontSize={24} marginBottom="$2">
        👋
      </Text>
      <Text
        color="$color"
        fontSize={19}
        fontWeight="600"
        fontFamily="$heading"
        marginBottom="$1"
        textAlign="center">
        {t('dashboard.welcome.title', 'Your journey begins')}
      </Text>
      <Text
        color="$textMuted"
        fontSize={13}
        lineHeight={20}
        fontFamily="$body"
        textAlign="center">
        {t('dashboard.welcome.subtitle', 'Start learning. Start practicing. Start connecting.')}
      </Text>
    </YStack>
  );
}
