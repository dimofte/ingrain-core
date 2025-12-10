import { YStack, XStack, Text, H1, H2, Card, Button, Paragraph } from 'tamagui';
import { Link } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';

export default function DashboardScreen() {
    const user = useAuthStore((s) => s.user);

    return (
        <YStack flex={1} backgroundColor="$background" padding="$4" gap="$4" testID="dashboard-container" data-testid="dashboard-container">
            {/* Header */}
            <YStack paddingTop="$6" gap="$2">
                <Text color="$textMuted">Welcome back,</Text>
                <H1 color="$color">{user?.email?.split('@')[0] ?? 'Learner'}</H1>
            </YStack>

            {/* Streak Card */}
            <Card
                backgroundColor="$surface"
                padding="$4"
                borderRadius="$4"
                data-testid="streak-card"
            >
                <XStack justifyContent="space-between" alignItems="center">
                    <YStack>
                        <Text color="$textMuted" fontSize="$3">Current Streak</Text>
                        <XStack alignItems="baseline" gap="$2">
                            <H2 color="$primary" testID="streak-display" data-testid="streak-display">0</H2>
                            <Text color="$color">days</Text>
                        </XStack>
                    </YStack>
                    <Text fontSize="$8">🔥</Text>
                </XStack>
            </Card>

            {/* Continue Learning */}
            <Card
                backgroundColor="$surface"
                padding="$4"
                borderRadius="$4"
                gap="$3"
            >
                <H2 color="$color">Continue Learning</H2>
                <Paragraph color="$textMuted">
                    Start your first lesson to begin your journey.
                </Paragraph>
                <Link href="/(tabs)/lesson/1" asChild>
                    <Button
                        backgroundColor="$primary"
                        color="white"
                        data-testid="continue-learning-button"
                        accessibilityLabel="Start first lesson"
                    >
                        Start First Lesson
                    </Button>
                </Link>
            </Card>

            {/* Progress Overview */}
            <Card
                backgroundColor="$surface"
                padding="$4"
                borderRadius="$4"
                gap="$3"
            >
                <H2 color="$color">Your Progress</H2>
                <XStack justifyContent="space-around">
                    <YStack alignItems="center">
                        <H2 color="$primary">0</H2>
                        <Text color="$textMuted" fontSize="$2">Lessons</Text>
                    </YStack>
                    <YStack alignItems="center">
                        <H2 color="$primary">0%</H2>
                        <Text color="$textMuted" fontSize="$2">Complete</Text>
                    </YStack>
                    <YStack alignItems="center">
                        <H2 color="$primary">0</H2>
                        <Text color="$textMuted" fontSize="$2">Hours</Text>
                    </YStack>
                </XStack>
            </Card>
        </YStack>
    );
}
