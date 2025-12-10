import { YStack, XStack, Text, H1, H2, Card, Button, Separator } from 'tamagui';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { supabase } from '@/lib/supabase';
import { queryClient } from '@/lib/queryClient';

export default function ProfileScreen() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const clear = useAuthStore((s) => s.clear);
    const theme = useSettingsStore((s) => s.theme);
    const setTheme = useSettingsStore((s) => s.setTheme);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        clear();
        queryClient.clear();
        router.replace('/(auth)/login');
    };

    return (
        <YStack flex={1} backgroundColor="$background" padding="$4" gap="$4">
            <YStack paddingTop="$6">
                <H1 color="$color">Profile</H1>
                <Text color="$textMuted">{user?.email}</Text>
            </YStack>

            {/* Settings */}
            <Card
                backgroundColor="$surface"
                padding="$4"
                borderRadius="$4"
                gap="$4"
            >
                <H2 color="$color">Settings</H2>

                {/* Theme Toggle */}
                <XStack justifyContent="space-between" alignItems="center">
                    <Text color="$color">Theme</Text>
                    <XStack gap="$2">
                        <Button
                            size="$2"
                            backgroundColor={theme === 'dark' ? '$primary' : '$background'}
                            onPress={() => setTheme('dark')}
                            testID="theme-toggle-dark" data-testid="theme-toggle-dark"
                            accessibilityLabel="Switch to dark theme"
                        >
                            Dark
                        </Button>
                        <Button
                            size="$2"
                            backgroundColor={theme === 'light' ? '$primary' : '$background'}
                            onPress={() => setTheme('light')}
                            testID="theme-toggle-light" data-testid="theme-toggle-light"
                            accessibilityLabel="Switch to light theme"
                        >
                            Light
                        </Button>
                    </XStack>
                </XStack>

                <Separator backgroundColor="$borderColor" />

                {/* Notifications */}
                <XStack justifyContent="space-between" alignItems="center">
                    <Text color="$color">Notifications</Text>
                    <Text color="$textMuted">Coming soon</Text>
                </XStack>
            </Card>

            {/* Logout */}
            <Button
                onPress={handleLogout}
                backgroundColor="$error"
                color="white"
                marginTop="auto"
                marginBottom="$4"
                data-testid="logout-button"
                accessibilityLabel="Log out"
            >
                Log Out
            </Button>
        </YStack>
    );
}
