import { Text, XStack, YStack } from 'tamagui';
import { BackButton } from '@/components/ui';
import { SectionProgressBar } from '@/components/domain/progress/SectionProgressBar';
import { CONTENT_MAX_WIDTH } from '@/constants/layout';
import type { SectionStatus } from '@/types';

interface LessonListHeaderProps {
  title: string;
  progressPercent: number;
  progressBlocks: SectionStatus[];
  /** Relative segment widths (lesson counts), parallel to progressBlocks. Equal widths if omitted. */
  sectionWeights?: number[];
  currentSectionProgress?: number; // 0-1, how much of current section is complete
  isScrolled?: boolean; // Show border and shadow when page is scrolled
  onBack: () => void;
  testID?: string;
}

/**
 * LessonListHeader - Sticky header with back button, title, percent, and progress bar
 * The 'current' block uses a gradient to show partial completion within the section
 */
export function LessonListHeader({
  title,
  progressPercent,
  progressBlocks,
  sectionWeights,
  currentSectionProgress = 0.5, // Default to 50% visual fill
  isScrolled = false,
  onBack,
  testID,
}: LessonListHeaderProps) {
  // Cross-platform shadow when scrolled (subtle, based on design.html)
  const scrolledShadow = isScrolled
    ? {
        shadowColor: '#33261D',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1, // Android
      }
    : {};

  return (
    <YStack
      backgroundColor="$background"
      paddingVertical={16}
      borderBottomWidth={1}
      borderBottomColor={isScrolled ? '$border' : 'transparent'}
      zIndex={10}
      {...scrolledShadow}
      testID={testID}
      data-testid={testID}>
      {/* Full-width bar, but content caps to the same column width as the list below */}
      <XStack
        width="100%"
        maxWidth={CONTENT_MAX_WIDTH}
        alignSelf="center"
        paddingHorizontal={20}
        alignItems="center"
        gap={16}>
        {/* Back arrow */}
        <BackButton
          onPress={onBack}
          accessibilityLabel="Back to dashboard"
          testID="lesson-list-back-button"
        />

        {/* Header content */}
        <YStack flex={1} gap={6}>
          {/* Title row with percentage */}
          <XStack alignItems="baseline" justifyContent="space-between">
            <Text
              fontFamily="$heading"
              fontSize={22}
              fontWeight="600"
              color="$color"
              lineHeight={22}>
              {title}
            </Text>
            <Text fontFamily="$body" fontSize={11} fontWeight="700" color="$primary">
              {progressPercent}%
            </Text>
          </XStack>

          {/* Progress blocks - uses SectionProgressBar for consistency */}
          <SectionProgressBar
            sections={progressBlocks.map((status, index) => ({
              id: `section-${index}`,
              status,
              weight: sectionWeights?.[index],
            }))}
            currentSectionProgress={currentSectionProgress}
            testID="lesson-list-progress-bar"
          />
        </YStack>
      </XStack>
    </YStack>
  );
}
