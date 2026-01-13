import { View, XStack } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import type { SectionStatus } from '@/types';

interface SectionProgressBarProps {
  sections: Array<{
    id: string;
    status: SectionStatus;
  }>;
  /** Progress within current section (0-1), used for gradient */
  currentSectionProgress: number;
  testID?: string;
}

/**
 * SectionProgressBar - Reusable progress indicator showing section completion
 *
 * Visual design:
 * - Complete sections: solid green ($success)
 * - Current section: gradient from primary (at progress point) to border
 * - Locked sections: solid grey ($border)
 *
 * Used in: Dashboard (under hero), Lesson List Header
 */
export function SectionProgressBar({
  sections,
  currentSectionProgress,
  testID,
}: SectionProgressBarProps) {
  if (!sections.length) return null;

  return (
    <XStack gap={4} testID={testID} data-testid={testID}>
      {sections.map((section) => {
        if (section.status === 'current') {
          // Current section uses gradient to show partial completion
          // Gradient: primary color up to progress point, then fades to border
          return (
            <View key={section.id} flex={1} height={6} borderRadius={3} overflow="hidden">
              <LinearGradient
                colors={['#4e8a96', '#4e8a96', '#f0e4d8']}
                locations={[0, currentSectionProgress, Math.min(currentSectionProgress + 0.3, 1)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ flex: 1, borderRadius: 3 }}
              />
            </View>
          );
        }

        return (
          <View
            key={section.id}
            flex={1}
            height={6}
            borderRadius={3}
            backgroundColor={section.status === 'complete' ? '$success' : '$border'}
          />
        );
      })}
    </XStack>
  );
}
