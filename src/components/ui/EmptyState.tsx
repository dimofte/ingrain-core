import { YStack, Text, H6 } from 'tamagui';
import { SearchX } from '@tamagui/lucide-icons';

interface EmptyStateProps {
  message: string;
  description?: string;
  icon?: typeof SearchX;
}

/**
 * EmptyState - Standard "no data" component per architecture docs.
 * Use when query returns no data.
 */
export function EmptyState({ message, description, icon: Icon = SearchX }: EmptyStateProps) {
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="$6" gap="$3">
      <Icon size={48} color="$textMuted" />
      <H6 color="$color" textAlign="center">
        {message}
      </H6>
      {description && (
        <Text color="$textMuted" textAlign="center">
          {description}
        </Text>
      )}
    </YStack>
  );
}
