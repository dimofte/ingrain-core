import { UserRound } from '@tamagui/lucide-icons';
import { useTranslation } from 'react-i18next';
import { Card, Text, XStack, YStack } from 'tamagui';

/** Tells the user that this app has no accounts and where their progress is. */
export function LocalProfileCard() {
  const { t } = useTranslation();
  return (
    <Card
      backgroundColor="$surface"
      padding="$4"
      borderRadius={12}
      borderWidth={1}
      borderColor="$border"
      testID="local-profile-card"
      data-testid="local-profile-card">
      <XStack alignItems="center" gap="$3">
        <YStack
          width={44}
          height={44}
          borderRadius={999}
          backgroundColor="rgba(78,138,150,0.12)"
          alignItems="center"
          justifyContent="center">
          <UserRound size={22} color="$primary" />
        </YStack>
        <YStack flex={1} gap={2}>
          <Text color="$color" fontSize={15} fontWeight="600" fontFamily="$body">
            {t('settings.localProfile.title')}
          </Text>
          <Text color="$textMuted" fontSize={13} lineHeight={18} fontFamily="$body">
            {t('settings.localProfile.description')}
          </Text>
        </YStack>
      </XStack>
    </Card>
  );
}
