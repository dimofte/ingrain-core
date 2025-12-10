import { YStack, Text, Button, H1, H3, Paragraph } from 'tamagui';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '@/stores/useSettingsStore';

export default function OnboardingScreen() {
    const router = useRouter();
    const setOnboardingComplete = useSettingsStore((s) => s.setOnboardingComplete);

    const handleStart = () => {
        setOnboardingComplete();
        router.replace('/(tabs)');
    };

    return (
        <YStack
            flex={1}
            padding="$6"
            justifyContent="center"
            backgroundColor="$background"
            gap="$6"
        >
            <YStack gap="$4">
                <H1 color="$color" textAlign="center">
                    Welcome to eql
                </H1>

                <Paragraph color="$textMuted" textAlign="center" fontSize="$5">
                    Your journey to lasting behavior change starts here.
                </Paragraph>
            </YStack>

            <YStack gap="$4" paddingVertical="$4">
                <YStack gap="$2">
                    <H3 color="$primary">🌱 Daily Practice</H3>
                    <Text color="$color">
                        Small, consistent steps lead to big changes. Just 5 minutes a day.
                    </Text>
                </YStack>

                <YStack gap="$2">
                    <H3 color="$primary">📅 Long-term Journey</H3>
                    <Text color="$color">
                        This isn&apos;t a quick fix. Expect weeks and months of practice for real transformation.
                    </Text>
                </YStack>

                <YStack gap="$2">
                    <H3 color="$primary">🌍 Real-World Application</H3>
                    <Text color="$color">
                        Apply what you learn in your daily life through homework assignments.
                    </Text>
                </YStack>
            </YStack>

            <Button
                onPress={handleStart}
                size="$5"
                backgroundColor="$primary"
                color="white"
                data-testid="start-learning-button"
            >
                Start First Lesson
            </Button>
        </YStack>
    );
}
