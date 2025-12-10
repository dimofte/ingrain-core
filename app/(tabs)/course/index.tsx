import { YStack, Text, H1, Card, Paragraph } from 'tamagui';
import { Link } from 'expo-router';

export default function CourseScreen() {
    return (
        <YStack flex={1} backgroundColor="$background" padding="$4" gap="$4" testID="course-list-container" data-testid="course-list-container">
            <YStack paddingTop="$6">
                <H1 color="$color">Course</H1>
                <Text color="$textMuted">Your learning journey</Text>
            </YStack>

            <YStack gap="$3">
                {['1', '2', '3'].map((courseId) => (
                    <Link
                        key={courseId}
                        href={`/(tabs)/course/${courseId}`}
                        asChild
                    >
                        <Card
                            backgroundColor="$surface"
                            padding="$4"
                            borderRadius="$4"
                            gap="$2"
                            data-testid={`course-item-${courseId}`}
                            accessibilityLabel={`Course ${courseId}`}
                        >
                            <Text color="$primary" fontSize="$2">Course {courseId}</Text>
                            <Paragraph color="$textMuted">
                                Click to view course details and lessons.
                            </Paragraph>
                        </Card>
                    </Link>
                ))}
            </YStack>
        </YStack>
    );
}
