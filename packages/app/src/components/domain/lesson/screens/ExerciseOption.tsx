import { Check } from '@tamagui/lucide-icons';
import { Stack, XStack } from 'tamagui';
import { Pressable } from 'react-native';
import { Markdown } from '@/components/ui';

export type OptionState = 'default' | 'selected' | 'correct' | 'incorrect' | 'show-correct';

interface ExerciseOptionProps {
  text: string;
  state?: OptionState;
  multiSelect?: boolean;
  onPress?: () => void;
  testID?: string;
  disabled?: boolean;
}

export function ExerciseOption({
  text,
  state = 'default',
  multiSelect = false,
  onPress,
  testID,
  disabled = false,
}: ExerciseOptionProps) {
  const isInteractive =
    !disabled && state !== 'correct' && state !== 'incorrect' && state !== 'show-correct';

  // Base styles
  const backgroundColor =
    state === 'correct' || state === 'show-correct'
      ? '$successBg'
      : state === 'incorrect'
        ? '$accentBg'
        : '$surface';

  const borderColor =
    state === 'correct' || state === 'show-correct'
      ? '$success'
      : state === 'incorrect'
        ? '$accent'
        : state === 'selected'
          ? '$textSecondary'
          : '$border';

  const borderStyle = state === 'show-correct' ? 'dashed' : 'solid';

  // Left bar color (for single-select)
  const barColor =
    state === 'correct' || state === 'show-correct'
      ? '$success'
      : state === 'incorrect'
        ? '$accent'
        : state === 'selected'
          ? '$primary'
          : '$border';

  const barWidth =
    state === 'selected' || state === 'correct' || state === 'incorrect' || state === 'show-correct'
      ? 4
      : 3;

  return (
    <Pressable
      onPress={isInteractive ? onPress : undefined}
      disabled={!isInteractive}
      accessibilityLabel={`${multiSelect ? 'Checkbox' : 'Option'}: ${text}. ${state === 'selected' ? 'Selected' : state === 'correct' ? 'Correct' : state === 'incorrect' ? 'Incorrect' : 'Not selected'}`}
      accessibilityRole={multiSelect ? 'checkbox' : 'radio'}>
      <XStack
        backgroundColor={backgroundColor}
        borderWidth={1}
        borderColor={borderColor}
        borderStyle={borderStyle}
        borderRadius="$4"
        padding="$4"
        paddingLeft={multiSelect ? '$4' : '$5'}
        gap={multiSelect ? '$3' : 0}
        alignItems="center"
        position="relative"
        hoverStyle={
          isInteractive
            ? {
                backgroundColor: '$surface',
                shadowColor: '$textPrimary',
                shadowOpacity: 0.06,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
              }
            : {}
        }
        data-testid={testID}>
        {/* Left bar for single-select */}
        {!multiSelect && (
          <Stack
            position="absolute"
            top="$3"
            bottom="$3"
            left="$3"
            width={barWidth}
            backgroundColor={barColor}
            borderRadius={2}
            animation="quick"
          />
        )}

        {/* Checkbox for multi-select */}
        {multiSelect && (
          <Stack
            width={20}
            height={20}
            borderWidth={2}
            borderColor={
              state === 'correct'
                ? '$success'
                : state === 'incorrect'
                  ? '$accent'
                  : state === 'show-correct'
                    ? '$success'
                    : '$borderStrong'
            }
            borderRadius={4}
            backgroundColor={
              state === 'correct'
                ? '$success'
                : state === 'incorrect'
                  ? '$accent'
                  : state === 'selected'
                    ? '$primary'
                    : '$surface'
            }
            alignItems="center"
            justifyContent="center"
            animation="quick">
            {(state === 'selected' || state === 'correct' || state === 'incorrect') && (
              <Check size={14} color="white" />
            )}
          </Stack>
        )}

        {/* Option text */}
        <Markdown
          variant="inline"
          flex={1}
          fontSize={15}
          lineHeight={22.5}
          color="$textPrimary"
          fontWeight={
            state === 'selected' || state === 'correct' || state === 'incorrect' ? '600' : '400'
          }
          marginLeft={multiSelect ? 0 : '$2'}
          fontFamily="$body">
          {text}
        </Markdown>
      </XStack>
    </Pressable>
  );
}
