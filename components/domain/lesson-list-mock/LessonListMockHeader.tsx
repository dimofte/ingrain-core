import { Text, View, XStack, YStack } from 'tamagui';
import { Pressable } from 'react-native';
import { ChevronLeft } from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface LessonListMockHeaderProps {
  title: string;
  progressPercent: number;
  progressBlocks: ('complete' | 'current' | 'locked')[];
  currentSectionProgress?: number; // 0-1, how much of current section is complete
  isScrolled?: boolean; // Show border and shadow when page is scrolled
  onBack: () => void;
  testID?: string;
}

/**
 * LessonListMockHeader - Sticky header with back button, title, percent, and progress bar
 * The 'current' block uses a gradient to show partial completion within the section
 */
export function LessonListMockHeader({
  title,
  progressPercent,
  progressBlocks,
  currentSectionProgress = 0.5, // Default to 50% visual fill
  isScrolled = false,
  onBack,
  testID,
}: LessonListMockHeaderProps) {
  // Cross-platform shadow when scrolled (matches design.html: box-shadow: 0 2px 8px rgba(51, 38, 29, 0.06))
  const scrolledShadow = isScrolled
    ? {
        shadowColor: 'rgba(51, 38, 29, 0.06)',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 8,
        elevation: 2, // Android
      }
    : {};

  return (
    <YStack
      backgroundColor="$background"
      paddingHorizontal={20}
      paddingVertical={16}
      borderBottomWidth={1}
      borderBottomColor={isScrolled ? '$border' : 'transparent'}
      {...scrolledShadow}
      testID={testID}
      data-testid={testID}>
      <XStack alignItems="center" gap={16}>
        {/* Back arrow */}
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Back to dashboard"
          testID="lesson-list-back-button"
          data-testid="lesson-list-back-button"
          style={{ opacity: 0.8 }}>
          <View alignItems="center" justifyContent="center">
            <ChevronLeft size={24} color="$color" strokeWidth={2.5} />
          </View>
        </Pressable>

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

          {/* Progress blocks */}
          <XStack gap={4}>
            {progressBlocks.map((status, index) => {
              if (status === 'current') {
                // Current block uses gradient: primary -> border at ~80%
                // This matches design.html: linear-gradient(90deg, var(--color-primary) 50%, var(--color-border) 80%)
                return (
                  <View key={index} flex={1} height={6} borderRadius={3} overflow="hidden">
                    <LinearGradient
                      colors={['#4e8a96', '#4e8a96', '#f0e4d8']}
                      locations={[
                        0,
                        currentSectionProgress,
                        Math.min(currentSectionProgress + 0.3, 1),
                      ]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{ flex: 1, borderRadius: 3 }}
                    />
                  </View>
                );
              }
              return (
                <View
                  key={index}
                  flex={1}
                  height={6}
                  borderRadius={3}
                  backgroundColor={status === 'complete' ? '$success' : '$border'}
                />
              );
            })}
          </XStack>
        </YStack>
      </XStack>
    </YStack>
  );
}
