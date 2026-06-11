import { useRef, useEffect, useCallback, useState } from 'react';
import { ScrollView, type NativeSyntheticEvent, type NativeScrollEvent } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button, YStack } from 'tamagui';
import { TopicCard, SectionHeader, LessonListHeader } from '@/components/domain/lesson-list';
import { EmptyState, LoadingSkeleton } from '@/components/ui';
import {
  useCourseStructure,
  calculateCourseProgress,
  calculateCurrentSectionProgress,
} from '@/hooks/useCourseStructure';
import { ACTIVE_LISTENING_COURSE_ID, ACTIVE_LISTENING_COURSE_TITLE } from '@/constants/courses';
import { TAB_ROUTES } from '@/constants/routes';
import type { SectionStatus } from '@/types';

export default function LessonListScreen() {
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  const {
    data: sections,
    isPending,
    isError,
    refetch,
  } = useCourseStructure(ACTIVE_LISTENING_COURSE_ID);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTopicY, setActiveTopicY] = useState<number | null>(null);
  const hasScrolledToActive = useRef(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(TAB_ROUTES.DASHBOARD as Href);
  };

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setIsScrolled(offsetY > 10);
  }, []);

  // Navigate to specific lesson
  const handleLessonPress = useCallback(
    (lessonId: string) => {
      router.push(TAB_ROUTES.LESSON_CONTENT(lessonId) as Href);
    },
    [router]
  );

  // Find the current lesson to continue
  const findCurrentLesson = useCallback(() => {
    if (!sections) return null;
    for (const section of sections) {
      for (const topic of section.topics) {
        if (topic.status === 'active') {
          // Find the current or first incomplete lesson
          const currentLesson = topic.lessons.find((l) => l.status === 'current');
          if (currentLesson) return currentLesson.id;
          // If no current, find first locked (would be next after completing current)
          const firstIncomplete = topic.lessons.find((l) => l.status !== 'complete');
          if (firstIncomplete) return firstIncomplete.id;
        }
      }
    }
    return null;
  }, [sections]);

  // Handle continue button press
  const handleContinue = useCallback(() => {
    const lessonId = findCurrentLesson();
    if (lessonId) {
      router.push(TAB_ROUTES.LESSON_CONTENT(lessonId) as Href);
    }
  }, [findCurrentLesson, router]);

  // Calculate progress data for the header
  const progressPercent = sections ? calculateCourseProgress(sections) : 0;
  const currentSectionProgress = sections ? calculateCurrentSectionProgress(sections) : 0;
  const progressBlocks: SectionStatus[] = sections ? sections.map((s) => s.status) : [];

  // Auto-scroll to active topic on mount (FR-016, SC-004)
  useEffect(() => {
    if (activeTopicY !== null && !hasScrolledToActive.current && scrollViewRef.current) {
      // Scroll to show the active topic, accounting for header (roughly 120px)
      const offset = Math.max(0, activeTopicY - 120);
      scrollViewRef.current.scrollTo({ y: offset, animated: true });
      hasScrolledToActive.current = true;
    }
  }, [activeTopicY]);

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

  if (!sections?.length) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        testID="lesson-list-container"
        data-testid="lesson-list-container">
        <LessonListHeader
          title={ACTIVE_LISTENING_COURSE_TITLE}
          progressPercent={0}
          progressBlocks={[]}
          onBack={handleBack}
          testID="lesson-list-header"
        />
        <YStack flex={1} padding="$4" justifyContent="center">
          <EmptyState message="No lessons found" description="Check back later for new lessons." />
        </YStack>
      </YStack>
    );
  }

  // Format section number (1 -> "01")
  const formatSectionNumber = (order: number) => String(order).padStart(2, '0');

  return (
    <YStack
      flex={1}
      backgroundColor="$background"
      testID="lesson-list-container"
      data-testid="lesson-list-container">
      {/* Sticky header */}
      <LessonListHeader
        title={ACTIVE_LISTENING_COURSE_TITLE}
        progressPercent={progressPercent}
        progressBlocks={progressBlocks}
        currentSectionProgress={currentSectionProgress}
        isScrolled={isScrolled}
        onBack={handleBack}
        testID="lesson-list-header"
      />

      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        testID="lesson-list-scroll"
        data-testid="lesson-list-scroll">
        <YStack width="100%" maxWidth={768}>
          {sections.map((section) => (
            <YStack key={section.id}>
              {/* Section Header */}
              <SectionHeader
                number={formatSectionNumber(section.section_order)}
                title={section.name}
                description={section.description ?? ''}
                status={section.status}
                testID={`section-header-${section.id}`}
              />

              {/* Topics in this section */}
              <YStack paddingHorizontal={20} gap={12}>
                {section.topics.map((topic) => (
                  <YStack
                    key={topic.id}
                    onLayout={
                      topic.status === 'active'
                        ? (event) => {
                            const { y } = event.nativeEvent.layout;
                            if (activeTopicY === null) {
                              setActiveTopicY(y);
                            }
                          }
                        : undefined
                    }>
                    <TopicCard
                      topic={topic}
                      onContinue={handleContinue}
                      onLessonPress={handleLessonPress}
                      testID={`topic-card-${topic.id}`}
                    />
                  </YStack>
                ))}
              </YStack>
            </YStack>
          ))}
        </YStack>
      </ScrollView>
    </YStack>
  );
}
