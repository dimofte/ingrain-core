import { Text, XStack, YStack } from 'tamagui';
import { Pressable } from 'react-native';
import { ChevronLeft } from '@tamagui/lucide-icons';

interface LessonListHeaderProps {
  courseTitle: string;
  onBack: () => void;
  testID?: string;
}

export function LessonListHeader({ courseTitle, onBack, testID }: LessonListHeaderProps) {
  return (
    <XStack alignItems="center" gap="$3" marginTop={10} marginBottom="$5">
      <Pressable
        onPress={onBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Back to dashboard"
        testID="lesson-list-back-button"
        data-testid="lesson-list-back-button"
        style={{ opacity: 0.8 }}>
        <YStack alignItems="center" justifyContent="center">
          <ChevronLeft size={24} color="$color" strokeWidth={1.5} />
        </YStack>
      </Pressable>
      <Text
        fontSize={19}
        fontWeight="600"
        fontFamily="$heading"
        color="$color"
        accessibilityRole="header"
        testID={testID}
        data-testid={testID}>
        {courseTitle}
      </Text>
    </XStack>
  );
}
