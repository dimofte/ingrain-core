import { Pressable } from 'react-native';
import { View } from 'tamagui';
import { ChevronLeft } from '@tamagui/lucide-icons';
import { SUBTLE_ICON_SHADOW } from '@/constants/shadows';

interface BackButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
  /** Negative offset so the disc optically aligns with the content edge. */
  marginLeft?: number;
  testID?: string;
}

/**
 * BackButton - Standard round icon back button used in page headers
 * (lesson list, settings). Soft primary-tinted disc with a subtle shadow that
 * drops while pressed.
 */
export function BackButton({
  onPress,
  accessibilityLabel,
  marginLeft = -6,
  testID,
}: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      data-testid={testID}>
      {({ pressed }) => (
        <View
          width={40}
          height={40}
          marginLeft={marginLeft}
          borderRadius={999}
          backgroundColor="rgba(78,138,150,0.12)"
          alignItems="center"
          justifyContent="center"
          scale={pressed ? 0.92 : 1}
          {...SUBTLE_ICON_SHADOW}
          shadowOpacity={pressed ? 0 : 1}
          hoverStyle={{ backgroundColor: 'rgba(78,138,150,0.18)' }}>
          <ChevronLeft size={22} color="$primary" strokeWidth={2.5} />
        </View>
      )}
    </Pressable>
  );
}
