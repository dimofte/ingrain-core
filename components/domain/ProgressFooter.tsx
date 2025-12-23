import { Text, XStack, YStack } from 'tamagui';

interface ProgressFooterProps {
  streak: number | null;
  completionPercentage: number;
  testID?: string;
}

export function ProgressFooter({ streak, completionPercentage, testID }: ProgressFooterProps) {
  const hasStreak = streak !== null && streak > 0;

  return (
    <XStack
      justifyContent={hasStreak ? 'space-between' : 'flex-start'}
      alignItems="center"
      paddingTop="$4"
      borderTopWidth={1}
      borderTopColor="$borderLight"
      testID={testID}
      data-testid={testID}>
      {hasStreak ? (
        <XStack gap="$2" alignItems="center" testID="progress-streak" data-testid="progress-streak">
          <Text fontSize="$5">🔥</Text>
          <YStack>
            <Text fontSize="$4" fontWeight="700" color="$color">
              {streak} days
            </Text>
            <Text fontSize="$2" color="$textMuted">
              streak
            </Text>
          </YStack>
        </XStack>
      ) : null}

      <YStack testID="progress-completion" data-testid="progress-completion">
        <Text fontSize="$4" fontWeight="700" color="$color">
          {completionPercentage}%
        </Text>
        <Text fontSize="$2" color="$textMuted">
          course complete
        </Text>
      </YStack>
    </XStack>
  );
}
