import { X } from '@tamagui/lucide-icons';
import { Stack, XStack } from 'tamagui';

interface LessonProgressHeaderProps {
  totalScreens: number;
  currentScreen: number;
  onClose?: () => void;
}

export function LessonProgressHeader({
  totalScreens,
  currentScreen,
  onClose,
}: LessonProgressHeaderProps) {
  return (
    <XStack alignItems="center" justifyContent="space-between" marginBottom="$6">
      {/* Close button */}
      <Stack
        width={32}
        height={32}
        alignItems="center"
        justifyContent="center"
        onPress={onClose}
        cursor="pointer"
        borderRadius="$2"
        hoverStyle={{ backgroundColor: '$surface' }}
        pressStyle={{ backgroundColor: '$surface' }}
        data-testid="lesson-close-button">
        <X size={20} color="$textTertiary" />
      </Stack>

      {/* Progress dots */}
      <XStack gap={6} flex={1} justifyContent="center" marginHorizontal="$4">
        {Array.from({ length: totalScreens }).map((_, index) => {
          const isCompleted = index < currentScreen;
          const isCurrent = index === currentScreen;

          return (
            <Stack
              key={index}
              width={isCurrent ? 24 : 8}
              height={8}
              borderRadius={isCurrent ? 4 : 50}
              backgroundColor={isCompleted ? '$successLight' : isCurrent ? '$primary' : '$border'}
              animation="quick"
              data-testid={`progress-dot-${index}`}
            />
          );
        })}
      </XStack>

      {/* Spacer for symmetry */}
      <Stack width={32} />
    </XStack>
  );
}
