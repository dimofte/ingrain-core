import { YStack, Text, H1, Card, Paragraph, Button } from 'tamagui';
import { ArrowLeft } from '@tamagui/lucide-icons';
import { useLocalSearchParams, Link } from 'expo-router';
import { Routes } from '@/constants/routes';

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();

  return (
    <YStack
      flex={1}
      backgroundColor="$background"
      padding="$4"
      gap="$4"
      testID="course-detail-container" data-testid="course-detail-container"
    >
      {/* Header with back navigation */}
      <YStack paddingTop="$6" gap="$2">
        <Link href={Routes.COURSE_LIST} asChild>
          <Button
            backgroundColor="$surface"
            color="$textMuted"
            icon={ArrowLeft}
            testID="back-button" data-testid="back-button"
            accessibilityLabel="Go back to courses"
          >
            Back to Courses
          </Button>
        </Link>
        <H1 color="$color">Course Details</H1>
        <Text color="$textMuted">ID: {courseId}</Text>
      </YStack>

      {/* Content placeholder */}
      <Card
        backgroundColor="$surface"
        padding="$4"
        borderRadius="$4"
        gap="$2"
      >
        <Text color="$primary" fontSize="$2">Course Content</Text>
        <Paragraph color="$textMuted">
          Course detail view for {courseId}. This screen will display sections and lessons once data is available.
        </Paragraph>
      </Card>

      {/* Sections placeholder */}
      <Card
        backgroundColor="$surface"
        padding="$4"
        borderRadius="$4"
        gap="$2"
      >
        <Text color="$primary" fontSize="$2">Sections</Text>
        <Paragraph color="$textMuted">
          Sections will be listed here with progress indicators.
        </Paragraph>
      </Card>

      {/* Lessons placeholder */}
      <Card
        backgroundColor="$surface"
        padding="$4"
        borderRadius="$4"
        gap="$2"
      >
        <Text color="$primary" fontSize="$2">Lessons</Text>
        <Paragraph color="$textMuted">
          Lessons will be listed here with completion status.
        </Paragraph>
      </Card>
    </YStack>
  );
}