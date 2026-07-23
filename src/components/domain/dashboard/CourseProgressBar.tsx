import { YStack, Text, XStack } from 'tamagui';
import { SectionProgressBar } from '@/components/domain/progress/SectionProgressBar';
import type { SectionStatus } from '@/types';

interface CourseProgressBarProps {
  /** Course name to display */
  courseName: string;
  /** Overall course completion percentage (0-100) */
  progressPercent: number;
  /** Sections with their status for the progress bar */
  sections: Array<{
    id: string;
    status: SectionStatus;
    /** Relative segment width (lesson count). Defaults to equal widths if omitted. */
    weight?: number;
  }>;
  /** Progress within current section (0-1) */
  currentSectionProgress: number;
  testID?: string;
}

/**
 * CourseProgressBar - Progress bar for the dashboard
 *
 * Shows overall completion percentage and section progress bars.
 * Designed to sit below the DashboardHero card.
 */
export function CourseProgressBar({
  courseName,
  progressPercent,
  sections,
  currentSectionProgress,
  testID,
}: CourseProgressBarProps) {
  return (
    <YStack gap="$2" testID={testID} data-testid={testID}>
      <XStack alignItems="center" justifyContent="space-between">
        <Text fontFamily="$body" fontSize={12} fontWeight={600} color="$textMuted">
          {courseName}
        </Text>
        <Text fontFamily="$body" fontSize={12} fontWeight={700} color="$primary">
          {progressPercent}%
        </Text>
      </XStack>
      <SectionProgressBar
        sections={sections}
        currentSectionProgress={currentSectionProgress}
        testID={`${testID}-bar`}
      />
    </YStack>
  );
}
