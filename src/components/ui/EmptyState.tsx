import { YStack, Text, H3, H6 } from 'tamagui';
import { SearchX } from '@tamagui/lucide-icons';

interface EmptyStateProps {
  message: string;
  description?: string;
  icon?: typeof SearchX;
  /**
   * Use smaller heading text (H6) for empty states nested inside a page that
   * already has a header and other sections (e.g. the quests tabs). Defaults
   * to false — the large H3 heading for full-page empty states (e.g. dashboard).
   */
  compact?: boolean;
}

/**
 * EmptyState - Standard "no data" component per architecture docs.
 * Use when query returns no data.
 */
export function EmptyState({
  message,
  description,
  icon: Icon = SearchX,
  compact = false,
}: EmptyStateProps) {
  const Heading = compact ? H6 : H3;
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="$6" gap="$3">
      <Icon size={compact ? 36 : 48} color="$textMuted" />
      <Heading color="$color" textAlign="center">
        {message}
      </Heading>
      {description && (
        <Text color="$textMuted" textAlign="center">
          {description}
        </Text>
      )}
    </YStack>
  );
}
