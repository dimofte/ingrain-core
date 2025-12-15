import { YStack, Text, Button, H1, H3, Paragraph } from 'tamagui';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTranslation } from 'react-i18next';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setOnboardingComplete = useSettingsStore((s) => s.setOnboardingComplete);

  const handleStart = () => {
    setOnboardingComplete();
    router.replace('/(tabs)');
  };

  return (
    <YStack flex={1} padding="$6" justifyContent="center" backgroundColor="$background" gap="$6">
      <YStack gap="$4">
        <H1 color="$color" textAlign="center">
          {t('auth.onboarding.title')}
        </H1>

        <Paragraph color="$textMuted" textAlign="center" fontSize="$5">
          {t('auth.onboarding.subtitle')}
        </Paragraph>
      </YStack>

      <YStack gap="$4" paddingVertical="$4">
        <YStack gap="$2">
          <H3 color="$primary">{t('auth.onboarding.dailyPractice.title')}</H3>
          <Text color="$color">{t('auth.onboarding.dailyPractice.description')}</Text>
        </YStack>

        <YStack gap="$2">
          <H3 color="$primary">{t('auth.onboarding.longTerm.title')}</H3>
          <Text color="$color">{t('auth.onboarding.longTerm.description')}</Text>
        </YStack>

        <YStack gap="$2">
          <H3 color="$primary">{t('auth.onboarding.realWorld.title')}</H3>
          <Text color="$color">{t('auth.onboarding.realWorld.description')}</Text>
        </YStack>
      </YStack>

      <Button
        onPress={handleStart}
        accessibilityLabel={t('auth.onboarding.button')}
        size="$5"
        backgroundColor="$primary"
        color="white"
        data-testid="start-learning-button">
        {t('auth.onboarding.button')}
      </Button>
    </YStack>
  );
}
