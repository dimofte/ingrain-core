import { YStack, Text, H1, Card, Paragraph, Button } from 'tamagui';
import { ArrowLeft } from '@tamagui/lucide-icons';
import { useLocalSearchParams, Link } from 'expo-router';
import { Routes } from '@/constants/routes';

export default function LessonScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();

  return (
    <YStack
      flex={1}
      backgroundColor="$background"
      padding="$4"
      gap="$4"
      testID="lesson-screen" data-testid="lesson-screen"
    >
      {/* Header with exit button */}
      <YStack paddingTop="$6" gap="$2">
        <Link href={Routes.DASHBOARD} asChild>
          <Button
            backgroundColor="$surface"
            color="$textMuted"
            icon={ArrowLeft}
            testID="exit-lesson-button" data-testid="exit-lesson-button"
            accessibilityLabel="Exit lesson"
          >
            Exit Lesson
          </Button>
        </Link>
        <H1 color="$color">Lesson</H1>
        <Text color="$textMuted">ID: {lessonId}</Text>
      </YStack>

      {/* Content placeholder */}
      <Card
        backgroundColor="$surface"
        padding="$4"
        borderRadius="$4"
        gap="$2"
      >
        <Text color="$primary" fontSize="$2">Lesson Content</Text>
        <Paragraph color="$textMuted">
          Lesson detail view for {lessonId}. This screen will display lesson content and exercises.
        </Paragraph>
      </Card>

      {/* Exercises placeholder */}
      <Card
        backgroundColor="$surface"
        padding="$4"
        borderRadius="$4"
        gap="$2"
      >
        <Text color="$primary" fontSize="$2">Exercises</Text>
        <Paragraph color="$textMuted">
          Exercises will be listed here with interactive components.
        </Paragraph>
      </Card>

      {/* Progress placeholder */}
      <Card
        backgroundColor="$surface"
        padding="$4"
        borderRadius="$4"
        gap="$2"
      >
        <Text color="$primary" fontSize="$2">Progress</Text>
        <Paragraph color="$textMuted">
          Progress tracking and completion status will appear here.
        </Paragraph>
      </Card>
    </YStack>
  );
}