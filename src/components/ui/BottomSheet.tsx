import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { Stack, type StackProps } from 'tamagui';
import { SHEET_FULL_WIDTH_BREAKPOINT, SHEET_MAX_WIDTH } from '@/constants/layout';

export interface BottomSheetProps extends StackProps {
  children: ReactNode;
  /**
   * When provided, renders a tappable full-screen backdrop behind the sheet that
   * calls this on press (tap-to-dismiss). Omit for non-modal sheets.
   */
  onDismiss?: () => void;
  backdropTestID?: string;
  backdropA11yLabel?: string;
}

/**
 * Bottom-anchored sheet shared by every sheet in the app (design `.bs-sheet`).
 * Full-width up to {@link SHEET_FULL_WIDTH_BREAKPOINT}, a centered
 * {@link SHEET_MAX_WIDTH}px panel above it. Owns the common chrome — optional
 * backdrop, top-rounded corners and upward shadow — while callers pass content
 * plus surface-specific props (backgroundColor, padding, gap, testID).
 */
export function BottomSheet({
  children,
  onDismiss,
  backdropTestID,
  backdropA11yLabel,
  ...sheetProps
}: BottomSheetProps) {
  const { width } = useWindowDimensions();
  const capped = width > SHEET_FULL_WIDTH_BREAKPOINT;

  return (
    <>
      {onDismiss ? (
        <Stack
          position="absolute"
          top={0}
          left={0}
          right={0}
          bottom={0}
          zIndex={20}
          backgroundColor="rgba(0, 0, 0, 0.4)"
          cursor="pointer"
          onPress={onDismiss}
          accessibilityLabel={backdropA11yLabel}
          testID={backdropTestID}
          {...(backdropTestID ? { 'data-testid': backdropTestID } : null)}
        />
      ) : null}

      {/* Centering wrapper — box-none so taps beside a capped sheet still reach
          the backdrop below. zIndex keeps every sheet above sibling overlays
          anchored to the same bottom edge. */}
      <Stack
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        zIndex={20}
        alignItems="center"
        pointerEvents="box-none">
        <Stack
          width="100%"
          maxWidth={capped ? SHEET_MAX_WIDTH : undefined}
          borderTopLeftRadius="$6"
          borderTopRightRadius="$6"
          shadowColor="$textPrimary"
          shadowOpacity={0.15}
          shadowRadius={20}
          shadowOffset={{ width: 0, height: -4 }}
          {...sheetProps}>
          {children}
        </Stack>
      </Stack>
    </>
  );
}
