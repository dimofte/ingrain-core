import { Check, X } from '@tamagui/lucide-icons';
import { Button, Stack, XStack } from 'tamagui';
import type { ReactNode } from 'react';

interface FeedbackSheetProps {
  type: 'success' | 'error';
  children: ReactNode;
  onContinue: () => void;
  testID?: string;
}

export function FeedbackSheet({ type, children, onContinue, testID }: FeedbackSheetProps) {
  const backgroundColor = type === 'success' ? '$successBg' : '$accentBg';
  const iconColor = type === 'success' ? '$successDark' : '$accentDark';
  const buttonColor = type === 'success' ? '$success' : '$accent';
  const buttonHoverColor = type === 'success' ? '$successDark' : '$accentDark';

  return (
    <Stack
      position="absolute"
      bottom={0}
      left={0}
      right={0}
      backgroundColor={backgroundColor}
      padding="$5"
      borderTopLeftRadius="$6"
      borderTopRightRadius="$6"
      shadowColor="$textPrimary"
      shadowOpacity={0.15}
      shadowRadius={20}
      shadowOffset={{ width: 0, height: -4 }}
      data-testid={testID}>
      {/* Feedback content */}
      <XStack gap="$3" alignItems="flex-start" marginBottom="$4">
        {type === 'success' ? (
          <Check size={20} color={iconColor} strokeWidth={2.5} />
        ) : (
          <X size={20} color={iconColor} strokeWidth={2.5} />
        )}
        <Stack flex={1} data-testid={`feedback-message-${type}`}>
          {children}
        </Stack>
      </XStack>

      {/* Continue button */}
      <Button
        backgroundColor={buttonColor}
        color="white"
        fontSize={15}
        fontWeight="600"
        fontFamily="$body"
        paddingVertical="$4"
        borderRadius="$3"
        onPress={onContinue}
        hoverStyle={{
          backgroundColor: buttonHoverColor,
        }}
        pressStyle={{
          backgroundColor: buttonHoverColor,
        }}
        data-testid="feedback-continue-button">
        Continue
      </Button>
    </Stack>
  );
}
