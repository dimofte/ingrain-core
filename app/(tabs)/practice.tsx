import { YStack, Text, H1, Card, Paragraph } from 'tamagui';

export default function PracticeScreen() {
    return (
        <YStack flex={1} backgroundColor="$background" padding="$4" gap="$4">
            <YStack paddingTop="$6">
                <H1 color="$color">Practice</H1>
                <Text color="$textMuted">Real-world homework</Text>
            </YStack>

            <Card
                backgroundColor="$surface"
                padding="$4"
                borderRadius="$4"
                gap="$2"
            >
                <Text color="$primary" fontSize="$2">No Active Practice</Text>
                <Paragraph color="$textMuted">
                    Complete lessons to unlock homework assignments for real-world practice.
                </Paragraph>
            </Card>
        </YStack>
    );
}
