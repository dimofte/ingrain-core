import { Button, Text } from 'tamagui';
import { BottomSheet } from '@/components/ui';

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
    <BottomSheet
      onDismiss={onContinue}
      backdropTestID="exit-sheet-overlay"
      backdropA11yLabel="Dismiss exit confirmation"
      backgroundColor="$background"
      padding="$5"
      paddingBottom="$6"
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
    </BottomSheet>
  );
}
