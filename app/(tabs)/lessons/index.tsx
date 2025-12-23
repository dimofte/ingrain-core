import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button, YStack } from 'tamagui';
import { LessonCard, LessonListHeader } from '@/components/domain';
import { EmptyState, LoadingSkeleton } from '@/components/ui';
import { useLessonList } from '@/hooks/useLessonList';
import { ACTIVE_LISTENING_COURSE_ID, ACTIVE_LISTENING_COURSE_TITLE } from '@/constants/courses';
import { TAB_ROUTES } from '@/constants/routes';

export default function LessonListScreen() {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useLessonList(ACTIVE_LISTENING_COURSE_ID);
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(TAB_ROUTES.DASHBOARD as Href);
  };

  if (isPending) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$4"
        gap="$4"
        testID="lesson-list-container"
        data-testid="lesson-list-container">
        <YStack paddingTop="$6" gap="$3">
          <LoadingSkeleton size="md" />
          <LoadingSkeleton size="lg" />
        </YStack>
        <LoadingSkeleton size="card" />
        <LoadingSkeleton size="card" />
        <LoadingSkeleton size="card" />
      </YStack>
    );
  }

  if (isError) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$4"
        gap="$4"
        testID="lesson-list-container"
        data-testid="lesson-list-container">
        <EmptyState message="Unable to load lessons" description="Please try again." />
        <Button
          onPress={() => refetch()}
          backgroundColor="$primary"
          color="$textInverse"
          accessibilityLabel="Retry loading lessons"
          testID="lesson-list-retry-button"
          data-testid="lesson-list-retry-button">
          Retry
        </Button>
      </YStack>
    );
  }

  if (!data?.length) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$4"
        gap="$4"
        testID="lesson-list-container"
        data-testid="lesson-list-container">
        <LessonListHeader courseTitle={ACTIVE_LISTENING_COURSE_TITLE} onBack={handleBack} />
        <EmptyState message="No lessons found" description="Check back later for new lessons." />
      </YStack>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#fffcf9' }}
      contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }}
      showsHorizontalScrollIndicator={false}
      testID="lesson-list-scroll"
      data-testid="lesson-list-scroll">
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$5"
        paddingBottom="$6"
        gap="$4"
        width="100%"
        maxWidth={768}
        testID="lesson-list-container"
        data-testid="lesson-list-container">
        <YStack paddingTop="$6" gap="$5">
          <LessonListHeader courseTitle={ACTIVE_LISTENING_COURSE_TITLE} onBack={handleBack} />
          <YStack gap="$4">
            {data.map((lesson) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                isExpanded={expandedLessonId === lesson.id}
                onExpand={() => setExpandedLessonId(lesson.id)}
                onNavigate={() => router.push(TAB_ROUTES.LESSON_CONTENT(lesson.id) as Href)}
                testID={`lesson-card-${lesson.id}`}
              />
            ))}
          </YStack>
        </YStack>
      </YStack>
    </ScrollView>
  );
}
