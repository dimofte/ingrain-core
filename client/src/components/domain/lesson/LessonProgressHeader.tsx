import { useContext } from 'react';
import { X } from '@tamagui/lucide-icons';
import { Stack, XStack } from 'tamagui';
import { ICON_BUTTON_PRESS_STYLE, SUBTLE_ICON_SHADOW } from '@/constants/shadows';
import type { ScreenResult } from '@/types/lesson-player';
import { appOptions } from '@/configureApp';
import { LessonScreenContext } from './LessonScreenContext';

interface LessonProgressHeaderProps {
  totalScreens: number;
  currentScreen: number;
  /** Results for each screen (null = not yet completed) */
  screenResults?: (ScreenResult | null)[];
  /**
   * Verdict the *current* screen has already earned, before it is completed. The
   * matching exercise sets it on the mistake that costs the screen, so the cost
   * is visible when it is incurred rather than at Continue time.
   */
  liveResult?: Extract<ScreenResult, 'incorrect'>;
  onClose?: () => void;
}

/**
 * Get the dot color based on screen state and result.
 * - Current screen: primary color (pill shape), or the incorrect red once
 *   `liveResult` says the screen has already been lost
 * - Completed correct/info: green ($successLight)
 * - Completed incorrect: red ($accentSoft)
 * - Upcoming: neutral ($border)
 */
function getDotColor(
  index: number,
  currentScreen: number,
  result: ScreenResult | null | undefined,
  liveResult?: ScreenResult
): string {
  if (index === currentScreen) {
    return liveResult === 'incorrect' ? '$accentSoft' : '$primary';
  }

  if (result === 'incorrect') {
    return '$accentSoft';
  }

  if (result === 'correct' || result === 'info') {
    return '$successLight';
  }

  return '$border';
}

export function LessonProgressHeader({
  totalScreens,
  currentScreen,
  screenResults,
  liveResult,
  onClose,
}: LessonProgressHeaderProps) {
  const screen = useContext(LessonScreenContext);
  const Action = appOptions().slots?.LessonHeaderAction;

  return (
    <XStack alignItems="center" justifyContent="space-between" marginBottom="$6">
      {/* Close button */}
      <Stack
        width={36}
        height={36}
        alignItems="center"
        justifyContent="center"
        onPress={onClose}
        cursor="pointer"
        borderRadius={999}
        backgroundColor="rgba(51,38,29,0.06)"
        {...SUBTLE_ICON_SHADOW}
        hoverStyle={{ backgroundColor: 'rgba(51,38,29,0.10)' }}
        pressStyle={ICON_BUTTON_PRESS_STYLE}
        accessibilityLabel="Close lesson"
        accessibilityRole="button"
        data-testid="lesson-close-button">
        <X size={20} color="$textPrimary" />
      </Stack>

      {/* Progress dots */}
      <XStack gap={6} flex={1} justifyContent="center" marginHorizontal="$4">
        {Array.from({ length: totalScreens }).map((_, index) => {
          const isCurrent = index === currentScreen;
          const result = screenResults?.[index];
          const dotColor = getDotColor(index, currentScreen, result, liveResult);

          return (
            <Stack
              key={index}
              width={isCurrent ? 24 : 8}
              height={8}
              borderRadius={isCurrent ? 4 : 50}
              backgroundColor={dotColor}
              animation="quick"
              data-testid={`progress-dot-${index}`}
              testID={`progress-dot-${index}`}
            />
          );
        })}
      </XStack>

      {/* The host app's action, or a spacer for symmetry */}
      <Stack width={32} height={32} alignItems="center" justifyContent="center">
        {Action && screen ? <Action screen={screen} /> : null}
      </Stack>
    </XStack>
  );
}
