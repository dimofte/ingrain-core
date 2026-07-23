import { ChevronLeft } from '@tamagui/lucide-icons';
import { useRouter } from 'expo-router';
import { YStack, XStack, Text, H1, H2, Card, Button, Separator } from 'tamagui';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { logout } from '@/lib/auth/logout';
import { CONTENT_MAX_WIDTH } from '@/constants/layout';

export default function SettingsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const handleLogout = async () => {
    try {
      await logout();
      // AuthGuard will handle redirect to login after session is cleared
    } catch (error) {
      console.error('Logout failed:', error);
      // Still let AuthGuard handle redirect
    }
  };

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
        <XStack alignItems="center" gap="$2" marginBottom="$2">
          <Button
            unstyled
            padding="$2"
            marginLeft={-8}
            onPress={handleBack}
            accessibilityLabel="Go back to dashboard"
            testID="settings-back-button"
            data-testid="settings-back-button">
            <ChevronLeft size={24} color="$color" />
          </Button>
          <H1 color="$color" fontSize={24} fontFamily="$heading">
            Settings
          </H1>
        </XStack>

        {/* User Info */}
        <YStack>
          <Text color="$textMuted" fontSize={13}>
            Signed in as
          </Text>
          <Text color="$color" fontSize={15} fontWeight="500">
            {user?.email}
          </Text>
        </YStack>

        {/* Settings Card */}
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

        {/* Logout */}
        <Button
          onPress={handleLogout}
          backgroundColor="$error"
          color="white"
          marginTop="auto"
          marginBottom="$4"
          borderRadius={8}
          hoverStyle={{ backgroundColor: '$error', opacity: 0.9 }}
          pressStyle={{ backgroundColor: '$error', opacity: 0.85 }}
          data-testid="logout-button"
          accessibilityLabel="Log out">
          Log Out
        </Button>
      </YStack>
    </YStack>
  );
}
