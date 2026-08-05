import { Check, X } from '@tamagui/lucide-icons';
import { Button, Stack, XStack } from 'tamagui';
import type { ReactNode } from 'react';
import { BottomSheet } from '@/components/ui';

interface FeedbackSheetProps {
  type: 'success' | 'error';
  children: ReactNode;
  onContinue: () => void;
  testID?: string;
  /** Hide the single leading icon when the content carries its own icons. */
  showIcon?: boolean;
}

export function FeedbackSheet({
  type,
  children,
  onContinue,
  testID,
  showIcon = true,
}: FeedbackSheetProps) {
  const backgroundColor = type === 'success' ? '$successBg' : '$accentBg';
  const iconColor = type === 'success' ? '$successDark' : '$accentDark';
  const buttonColor = type === 'success' ? '$success' : '$accent';
  const buttonHoverColor = type === 'success' ? '$successDark' : '$accentDark';

  return (
    <BottomSheet backgroundColor={backgroundColor} padding="$5" data-testid={testID}>
      {/* Feedback content */}
      <XStack gap="$3" alignItems="flex-start" marginBottom="$4">
        {showIcon &&
          (type === 'success' ? (
            <Check size={20} color={iconColor} strokeWidth={2.5} />
          ) : (
            <X size={20} color={iconColor} strokeWidth={2.5} />
          ))}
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
    </BottomSheet>
  );
}
