import { Text, View, XStack, YStack } from 'tamagui';
import type { SectionStatus } from './mockData';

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
  locked: '$border',
};

const separatorColors: Record<SectionStatus, string> = {
  complete: '$successLight',
  current: '$primaryPale',
  locked: '$border',
};

/**
 * SectionHeader - Big number with vertical separator and title/description
 * Colors vary based on section status
 */
export function SectionHeader({ number, title, description, status, testID }: SectionHeaderProps) {
  return (
    <XStack
      alignItems="center"
      gap="$3"
      paddingHorizontal={20}
      paddingTop={16}
      paddingBottom={20}
      testID={testID}
      data-testid={testID}>
      {/* Number container */}
      <YStack alignItems="center" flexShrink={0}>
        <Text
          fontFamily="$heading"
          fontSize={32}
          fontWeight="600"
          lineHeight={32}
          color={numberColors[status]}>
          {number}
        </Text>
      </YStack>

      {/* Vertical separator */}
      <View
        width={2}
        alignSelf="stretch"
        backgroundColor={separatorColors[status]}
        borderRadius={1}
      />

      {/* Title and description */}
      <YStack flex={1} justifyContent="center">
        <Text fontFamily="$heading" fontSize={19} fontWeight="600" color="$color" marginBottom={4}>
          {title}
        </Text>
        <Text fontFamily="$body" fontSize={13} color="$textMuted" lineHeight={18}>
          {description}
        </Text>
      </YStack>
    </XStack>
  );
}
