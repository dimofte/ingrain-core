import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Platform, ScrollView as RNScrollView, View } from 'react-native';
import { ScrollView, YStack } from 'tamagui';
import {
  LessonCardMock,
  LessonListMockHeader,
  SectionHeader,
  mockCourseData,
} from '@/components/domain/lesson-list-mock';

/**
 * Lesson List Mock Page
 * A pixel-perfect implementation of the lesson list design from design.html
 * Temporary URL: /lesson-list-mock
 *
 * Expand/collapse logic:
 * - Only one non-active card can be expanded at a time
 * - Clicking a collapsed card expands it and collapses any other expanded card
 * - The active (up-next) card is always expanded and cannot be collapsed
 */
export default function LessonListMockScreen() {
  const router = useRouter();
  const scrollViewRef = useRef<RNScrollView>(null);
  const cardRefs = useRef<Record<string, View | null>>({});

  // Track which non-active lesson is currently expanded (null = none)
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);
  // Track scroll position for header border/shadow
  const [isScrolled, setIsScrolled] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  // Calculate current section progress for the gradient
  // Section 2 has 4 lessons, 1 completed (The Smartphone Stoop) = 25%
  // But the gradient should extend a bit further to show current lesson progress
  const currentSectionProgress = 0.25; // 1/4 lessons complete in current section

  // Get all lessons flattened for easier lookup
  const allLessons = mockCourseData.sections.flatMap((s) => s.lessons);

  // Find the active lesson and the one before it
  const activeLessonIndex = allLessons.findIndex((l) => l.status === 'active');
  const previousLessonId = activeLessonIndex > 0 ? allLessons[activeLessonIndex - 1].id : null;

  // Scroll to the card before the active one after layout is complete
  useEffect(() => {
    if (!previousLessonId) return;

    // Wait for layout to settle, then measure and scroll
    const timer = setTimeout(() => {
      const targetRef = cardRefs.current[previousLessonId];

      if (targetRef) {
        if (Platform.OS === 'web') {
          // On web, use scrollIntoView for reliable scrolling
          const element = targetRef as unknown as HTMLElement;
          if (element?.scrollIntoView) {
            element.scrollIntoView({ block: 'start', behavior: 'instant' });
          }
        } else if (scrollViewRef.current) {
          // On native, use measure API
          targetRef.measure?.(
            (
              _x: number,
              _y: number,
              _width: number,
              _height: number,
              _pageX: number,
              pageY: number
            ) => {
              scrollViewRef.current?.scrollTo({ y: pageY, animated: false });
            }
          );
        }
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [previousLessonId]);

  const handleScroll = (event: { nativeEvent: { contentOffset: { y: number } } }) => {
    const scrollY = event.nativeEvent.contentOffset.y;
    setIsScrolled(scrollY > 10);
  };

  const handleToggle = (lessonId: string) => {
    const lesson = allLessons.find((l) => l.id === lessonId);
    // Don't toggle active or locked lessons
    if (lesson?.status === 'active' || lesson?.status === 'locked') return;

    // Completed cards don't collapse when clicked - only when another card expands
    // So if clicking the already-expanded card, do nothing
    if (expandedLessonId === lessonId) return;

    // Expand clicked card (this collapses any other expanded card)
    setExpandedLessonId(lessonId);
  };

  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Sticky header with gradient progress bar */}
      <LessonListMockHeader
        title={mockCourseData.title}
        progressPercent={mockCourseData.progressPercent}
        progressBlocks={mockCourseData.progressBlocks}
        currentSectionProgress={currentSectionProgress}
        isScrolled={isScrolled}
        onBack={handleBack}
        testID="lesson-list-mock-header"
      />

      {/* Scrollable content */}
      <ScrollView
        ref={scrollViewRef}
        flex={1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        onScroll={handleScroll}
        scrollEventThrottle={16}>
        {mockCourseData.sections.map((section) => (
          <YStack key={section.id}>
            {/* Section header */}
            <SectionHeader
              number={section.number}
              title={section.title}
              description={section.description}
              status={section.status}
              testID={`section-header-${section.id}`}
            />

            {/* Lesson cards for this section */}
            <YStack paddingHorizontal={20} gap={12}>
              {section.lessons.map((lesson) => {
                // Active lessons are always expanded
                // Other lessons are expanded only if they match expandedLessonId
                const isExpanded = lesson.status === 'active' || expandedLessonId === lesson.id;

                return (
                  <View
                    key={lesson.id}
                    ref={(ref) => {
                      cardRefs.current[lesson.id] = ref;
                    }}>
                    <LessonCardMock
                      lesson={lesson}
                      isExpanded={isExpanded}
                      onToggle={() => handleToggle(lesson.id)}
                      testID={`lesson-card-${lesson.id}`}
                    />
                  </View>
                );
              })}
            </YStack>
          </YStack>
        ))}
      </ScrollView>
    </YStack>
  );
}
