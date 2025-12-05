import { YStack, Text, H1, Card, Paragraph } from 'tamagui';

export default function CourseScreen() {
    return (
        <YStack flex={1} backgroundColor="$background" padding="$4" gap="$4">
            <YStack paddingTop="$6">
                <H1 color="$color">Course</H1>
                <Text color="$textMuted">Your learning journey</Text>
            </YStack>

            <Card
                backgroundColor="$surface"
                padding="$4"
                borderRadius="$4"
                gap="$2"
            >
                <Text color="$primary" fontSize="$2">Coming Soon</Text>
                <Paragraph color="$textMuted">
                    Course content will be available once lessons are added to the database.
                </Paragraph>
            </Card>
        </YStack>
    );
}
