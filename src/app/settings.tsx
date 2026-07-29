import { LogOut } from '@tamagui/lucide-icons';
import { useRouter } from 'expo-router';
import { YStack, XStack, Text, H1, H2, Card, Button, Separator } from 'tamagui';
import { BackButton } from '@/components/ui';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { logout } from '@/lib/auth/logout';
import { CONTENT_MAX_WIDTH } from '@/constants/layout';

/**
 * Preferences (theme / notifications) are hidden until the settings they expose
 * are actually supported. Flip to `true` to bring the section back.
 */
const SHOW_PREFERENCES = false;

export default function SettingsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const email = user?.email ?? '';
  const initial = email.charAt(0).toUpperCase() || '?';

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

        {/* Account card - signed-in user + logout */}
        <Card
          backgroundColor="$surface"
          padding="$4"
          borderRadius={12}
          gap="$4"
          borderWidth={1}
          borderColor="$border"
          testID="account-card"
          data-testid="account-card">
          <XStack alignItems="center" gap="$3">
            {/* Avatar disc with the email initial */}
            <YStack
              width={44}
              height={44}
              borderRadius={999}
              backgroundColor="rgba(78,138,150,0.12)"
              alignItems="center"
              justifyContent="center">
              <Text color="$primary" fontSize={18} fontWeight="700" fontFamily="$body">
                {initial}
              </Text>
            </YStack>

            <YStack flex={1} gap={2}>
              <Text color="$textMuted" fontSize={12} fontFamily="$body">
                Signed in as
              </Text>
              <Text
                color="$color"
                fontSize={15}
                fontWeight="600"
                fontFamily="$body"
                numberOfLines={1}
                ellipsizeMode="tail">
                {email}
              </Text>
            </YStack>
          </XStack>

          <Separator backgroundColor="$border" />

          <Button
            onPress={handleLogout}
            chromeless
            justifyContent="flex-start"
            paddingHorizontal="$2"
            marginHorizontal={-8}
            height={40}
            borderRadius={8}
            icon={<LogOut size={18} color="$error" />}
            color="$error"
            fontFamily="$body"
            fontSize={15}
            fontWeight="600"
            hoverStyle={{ backgroundColor: '$backgroundHover' }}
            pressStyle={{ opacity: 0.7 }}
            data-testid="logout-button"
            testID="logout-button"
            accessibilityLabel="Log out">
            Log Out
          </Button>
        </Card>
      </YStack>
    </YStack>
  );
}
