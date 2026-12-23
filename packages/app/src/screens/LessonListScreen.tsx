import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import { ScrollView, type NativeSyntheticEvent, type NativeScrollEvent } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button, YStack } from 'tamagui';
import { TopicCard, SectionHeader, LessonListHeader } from '@/components/domain/lesson-list';
import { EmptyState, LoadingSkeleton } from '@/components/ui';
import { TriangleAlert, SearchX } from '@tamagui/lucide-icons';
import {
  calculateCourseProgress,
  calculateCurrentSectionProgress,
} from '@/hooks/useCourseStructure';
import { usePacedCourseStructure } from '@/hooks/usePacing';
import { findLastOpenedTopic } from '@/lib/utils/courseStructure';
import { calculateSectionWeight } from '@/lib/utils/progressCalculations';
import { appOptions } from '@/configureApp';
import { TAB_ROUTES } from '@/constants/routes';
import { CONTENT_MAX_WIDTH } from '@/constants/layout';
import type { SectionStatus } from '@/types';

export default function LessonListScreen() {
  const router = useRouter();
  const { course } = appOptions();
  const scrollViewRef = useRef<ScrollView>(null);
  const { data: sections, isPending, isError, refetch } = usePacedCourseStructure(course.id);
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

  // Navigate to specific lesson (also used as the "continue" affordance: the
  // active topic's current step is the start point).
  const handleLessonPress = useCallback(
    (lessonId: string) => {
      router.push(TAB_ROUTES.LESSON_CONTENT(lessonId) as Href);
    },
    [router]
  );

  // Calculate progress data for the header
  const progressPercent = sections ? calculateCourseProgress(sections) : 0;
  const currentSectionProgress = sections ? calculateCurrentSectionProgress(sections) : 0;
  const progressBlocks: SectionStatus[] = sections ? sections.map((s) => s.status) : [];
  // Segment widths proportional to each section's lesson count (memoized: O(topics)).
  const sectionWeights = useMemo(
    () => (sections ? sections.map(calculateSectionWeight) : []),
    [sections]
  );

  // Under a pacing limit every row is collapsed — the held topic by design, everything
  // before it because it's finished — so the list opens on nothing. Expand the topic the
  // dashboard's 'Latest topic' card names, which is the one the note talks about. Never
  // the limited topic itself, in the edge case where it is also the last one opened.
  const autoExpandTopicId = useMemo(() => {
    if (!sections) return null;
    const limited = sections
      .flatMap((s) => s.topics)
      .find((t) => t.lessons.some((l) => l.pacing !== 'none'));
    if (!limited) return null;
    const lastOpened = findLastOpenedTopic(sections);
    return lastOpened && lastOpened.id !== limited.id ? lastOpened.id : null;
  }, [sections]);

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
        <EmptyState
          message="Unable to load lessons"
          description="Please try again."
          icon={TriangleAlert}
        />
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
          title={course.title}
          progressPercent={0}
          progressBlocks={[]}
          onBack={handleBack}
          testID="lesson-list-header"
        />
        <YStack flex={1} padding="$4" justifyContent="center">
          <EmptyState
            message="No lessons found"
            description="Check back later for new lessons."
            icon={SearchX}
            compact
          />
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
        title={course.title}
        progressPercent={progressPercent}
        progressBlocks={progressBlocks}
        sectionWeights={sectionWeights}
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
        <YStack width="100%" maxWidth={CONTENT_MAX_WIDTH}>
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

              {/* Topics in this section — cardless list rows divided by borders */}
              <YStack paddingHorizontal={20} paddingBottom={4}>
                {section.topics.map((topic, index) => (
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
                      onLessonPress={handleLessonPress}
                      isLast={index === section.topics.length - 1}
                      autoExpand={topic.id === autoExpandTopicId}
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
