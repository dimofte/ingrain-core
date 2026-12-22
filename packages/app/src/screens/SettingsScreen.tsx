import { useRouter } from 'expo-router';
import { YStack, XStack, Text, H1, H2, Card, Button, Separator } from 'tamagui';
import { appOptions } from '@/configureApp';
import { LocalProfileCard } from '@/components/domain';
import { BackButton } from '@/components/ui';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { CONTENT_MAX_WIDTH } from '@/constants/layout';

/**
 * Preferences (theme / notifications) are hidden until the settings they expose
 * are actually supported. Flip to `true` to bring the section back.
 */
const SHOW_PREFERENCES = false;

export default function SettingsScreen() {
  const router = useRouter();
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const AccountCard = appOptions().identity?.AccountCard ?? LocalProfileCard;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <YStack flex={1} backgroundColor="$background" alignItems="center">
      <YStack
        flex={1}
        width="100%"
        maxWidth={CONTENT_MAX_WIDTH}
        padding="$5"
        paddingTop="$8"
        gap="$4">
        {/* Back Navigation */}
        <XStack alignItems="center" gap={16} marginBottom="$2">
          <BackButton
            onPress={handleBack}
            accessibilityLabel="Go back to dashboard"
            testID="settings-back-button"
          />
          <H1 color="$color" fontSize={22} fontWeight="600" fontFamily="$heading">
            Settings
          </H1>
        </XStack>

        {/* Settings Card */}
        {SHOW_PREFERENCES && (
          <Card
            backgroundColor="$backgroundCard"
            padding="$4"
            borderRadius={12}
            gap="$4"
            borderWidth={1}
            borderColor="$border">
            <H2 color="$color" fontSize={17} fontFamily="$heading">
              Preferences
            </H2>

            {/* Theme Toggle */}
            <XStack justifyContent="space-between" alignItems="center">
              <Text color="$color" fontSize={15}>
                Theme
              </Text>
              <XStack gap="$2">
                <Button
                  size="$2"
                  backgroundColor={theme === 'dark' ? '$primary' : '$background'}
                  borderWidth={theme === 'dark' ? 0 : 1}
                  borderColor="$border"
                  onPress={() => setTheme('dark')}
                  testID="theme-toggle-dark"
                  data-testid="theme-toggle-dark"
                  accessibilityLabel="Switch to dark theme">
                  <Text color={theme === 'dark' ? '$textInverse' : '$color'} fontSize={13}>
                    Dark
                  </Text>
                </Button>
                <Button
                  size="$2"
                  backgroundColor={theme === 'light' ? '$primary' : '$background'}
                  borderWidth={theme === 'light' ? 0 : 1}
                  borderColor="$border"
                  onPress={() => setTheme('light')}
                  testID="theme-toggle-light"
                  data-testid="theme-toggle-light"
                  accessibilityLabel="Switch to light theme">
                  <Text color={theme === 'light' ? '$textInverse' : '$color'} fontSize={13}>
                    Light
                  </Text>
                </Button>
              </XStack>
            </XStack>

            <Separator backgroundColor="$border" />

            {/* Notifications */}
            <XStack justifyContent="space-between" alignItems="center">
              <Text color="$color" fontSize={15}>
                Notifications
              </Text>
              <Text color="$textMuted" fontSize={13}>
                Coming soon
              </Text>
            </XStack>
          </Card>
        )}

        <AccountCard />
      </YStack>
    </YStack>
  );
}
