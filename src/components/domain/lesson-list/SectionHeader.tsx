import { Text, XStack, YStack } from 'tamagui';
import type { SectionStatus } from '@/types';

interface SectionHeaderProps {
  number: string;
  title: string;
  description: string;
  status: SectionStatus;
  testID?: string;
}

const numberColors: Record<SectionStatus, string> = {
  complete: '$success',
  current: '$primary',
  locked: '$textMuted',
};

// Tinted rounded background per status (matches design.html .section-header tints).
const headerBackground: Record<SectionStatus, string> = {
  complete: 'rgba(124, 148, 115, 0.12)',
  current: 'rgba(78, 138, 150, 0.12)',
  locked: 'rgba(168, 154, 143, 0.10)',
};

/**
 * SectionHeader - Big number alongside title/description inside a soft tinted card.
 * The tint and number colour vary based on the section's status.
 */
export function SectionHeader({ number, title, description, status, testID }: SectionHeaderProps) {
  return (
    <XStack
      alignItems="center"
      gap="$3"
      marginHorizontal={20}
      marginVertical={12}
      paddingVertical={12}
      paddingHorizontal={16}
      borderRadius={12}
      backgroundColor={headerBackground[status]}
      testID={testID}
      data-testid={testID}>
      {/* Big number */}
      <Text
        fontFamily="$heading"
        fontSize={27}
        fontWeight="600"
        lineHeight={27}
        flexShrink={0}
        color={numberColors[status]}>
        {number}
      </Text>

      {/* Title and description */}
      <YStack flex={1} justifyContent="center">
        <Text fontFamily="$heading" fontSize={19} fontWeight="600" color="$color" marginBottom={4}>
          {title}
        </Text>
        {!!description && (
          <Text fontFamily="$body" fontSize={13} color="$textMuted" lineHeight={18}>
            {description}
          </Text>
        )}
      </YStack>
    </XStack>
  );
}
