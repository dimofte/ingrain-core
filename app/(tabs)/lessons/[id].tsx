import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { ArrowLeft } from '@tamagui/lucide-icons';
import { Button, Card, H1, Paragraph, Text, YStack } from 'tamagui';
import { TAB_ROUTES } from '@/constants/routes';

export default function LessonContentScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(TAB_ROUTES.LESSON_LIST as Href);
  };

  return (
    <YStack
      flex={1}
      backgroundColor="$background"
      padding="$4"
      gap="$4"
      testID="lesson-content-container"
      data-testid="lesson-content-container">
      <YStack paddingTop="$6" gap="$2">
        <Button
          size="$3"
          backgroundColor="$surface"
          borderWidth={1}
          borderColor="$border"
          color="$color"
          icon={ArrowLeft}
          onPress={handleBack}
          testID="lesson-content-back-button"
          data-testid="lesson-content-back-button"
          accessibilityLabel="Back to lesson list">
          Back
        </Button>
        <H1 color="$color">Lesson</H1>
        <Text color="$textMuted">ID: {id}</Text>
      </YStack>

      <Card backgroundColor="$surface" padding="$4" borderRadius="$4" gap="$2">
        <Text color="$primary" fontSize="$2">
          Lesson Content
        </Text>
        <Paragraph color="$textMuted">
          Lesson detail view for {id}. This screen will display lesson content and exercises.
        </Paragraph>
      </Card>
    </YStack>
  );
}
