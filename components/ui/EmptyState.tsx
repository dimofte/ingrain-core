import { YStack, Text, H3 } from 'tamagui';

interface EmptyStateProps {
    message: string;
    description?: string;
    icon?: string;
}

/**
 * EmptyState - Standard "no data" component per architecture docs.
 * Use when query returns no data.
 */
export function EmptyState({ message, description, icon = '📭' }: EmptyStateProps) {
    return (
        <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            padding="$6"
            gap="$3"
        >
            <Text fontSize="$10">{icon}</Text>
            <H3 color="$color" textAlign="center">
                {message}
            </H3>
            {description && (
                <Text color="$textMuted" textAlign="center">
                    {description}
                </Text>
            )}
        </YStack>
    );
}
