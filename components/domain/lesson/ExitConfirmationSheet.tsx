import { Button, Stack, Text } from 'tamagui';

interface ExitConfirmationSheetProps {
  onContinue: () => void;
  onLeave: () => void;
}

/**
 * Bottom sheet confirmation for exiting a lesson.
 * Shows "Quit lesson?" with "Continue learning" and "Leave" buttons.
 * Per FR-013 to FR-019.
 */
export function ExitConfirmationSheet({ onContinue, onLeave }: ExitConfirmationSheetProps) {
  return (
    <>
      {/* Backdrop overlay - tapping dismisses (same as Continue learning) */}
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        backgroundColor="rgba(0, 0, 0, 0.4)"
        onPress={onContinue}
        cursor="pointer"
        accessibilityLabel="Dismiss exit confirmation"
        data-testid="exit-sheet-overlay"
      />

      {/* Sheet content */}
      <Stack
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        backgroundColor="$background"
        padding="$5"
        paddingBottom="$6"
        borderTopLeftRadius="$6"
        borderTopRightRadius="$6"
        shadowColor="$textPrimary"
        shadowOpacity={0.15}
        shadowRadius={20}
        shadowOffset={{ width: 0, height: -4 }}
        gap="$4"
        data-testid="exit-confirmation-sheet">
        {/* Title */}
        <Text
          fontFamily="$heading"
          fontSize={20}
          fontWeight="600"
          color="$textPrimary"
          textAlign="center"
          marginBottom="$2"
          data-testid="exit-sheet-title">
          Quit lesson?
        </Text>

        {/* Continue learning button - primary */}
        <Button
          backgroundColor="$primary"
          color="white"
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          onPress={onContinue}
          hoverStyle={{ backgroundColor: '$primaryDark' }}
          pressStyle={{ backgroundColor: '$primaryDark' }}
          data-testid="exit-continue-button">
          Continue learning
        </Button>

        {/* Leave button - ghost danger style */}
        <Button
          backgroundColor="transparent"
          color="$accent"
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          borderWidth={1}
          borderColor="$accent"
          onPress={onLeave}
          hoverStyle={{
            backgroundColor: '$accentBg',
          }}
          pressStyle={{
            backgroundColor: '$accentBg',
          }}
          data-testid="exit-leave-button">
          Leave
        </Button>
      </Stack>
    </>
  );
}
