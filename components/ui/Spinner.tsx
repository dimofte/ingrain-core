import { Spinner as TamaguiSpinner, YStack, Text } from 'tamagui';

interface SpinnerProps {
    size?: 'small' | 'large';
    message?: string;
}

/**
 * Spinner - Standard mutation loader per architecture docs.
 * Use for mutations/actions (e.g., "Submitting answer").
 */
export function Spinner({ size = 'large', message }: SpinnerProps) {
    return (
        <YStack alignItems="center" justifyContent="center" gap="$2">
            <TamaguiSpinner size={size} color="$primary" />
            {message && (
                <Text color="$textMuted" fontSize="$3">
                    {message}
                </Text>
            )}
        </YStack>
    );
}
