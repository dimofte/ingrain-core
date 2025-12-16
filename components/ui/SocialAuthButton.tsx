import { useState } from 'react';
import { Button, XStack, Text } from 'tamagui';
import { useTranslation } from 'react-i18next';
import { Spinner } from './Spinner';
import type { OAuthProvider } from '@/lib/auth/oauth';

interface SocialAuthButtonProps {
  provider: OAuthProvider;
  onPress: () => Promise<void>;
  disabled?: boolean;
  testID?: string;
}

/**
 * SocialAuthButton - Standard button for OAuth providers.
 *
 * Displays provider-specific icon/text and handles loading state.
 * Per architecture: Uses standard loading components (Spinner).
 */
export function SocialAuthButton({
  provider,
  onPress,
  disabled = false,
  testID,
}: SocialAuthButtonProps) {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const handlePress = async () => {
    if (isLoading || disabled) return;

    setIsLoading(true);
    try {
      await onPress();
    } finally {
      setIsLoading(false);
    }
  };

  const label = (() => {
    switch (provider) {
      case 'google':
        return t('auth.continueWithGoogle');
      /*
        TODO - Apple login: Re-enable provider label when Apple OAuth is enabled.
        case 'apple':
          return t('auth.continueWithApple');
      */
      default:
        return t('auth.continueWith', { provider });
    }
  })();

  const iconText = (() => {
    // Icons can be added later using @tamagui/lucide-icons or similar
    // For now, just return the provider name
    switch (provider) {
      case 'google':
        return 'G';
      /*
        TODO - Apple login: Add Apple icon/text when Apple OAuth is enabled.
        case 'apple':
          return '';
      */
      default:
        return '';
    }
  })();

  return (
    <Button
      size="$5"
      backgroundColor="$background"
      borderColor="$borderColor"
      borderWidth={1}
      onPress={handlePress}
      disabled={isLoading || disabled}
      opacity={isLoading || disabled ? 0.5 : 1}
      testID={testID}
      data-testid={testID || `${provider}-auth-button`}
      accessibilityLabel={label}
      width="100%"
      marginVertical="$2">
      {isLoading ? (
        <Spinner size="small" />
      ) : (
        <XStack gap="$2" alignItems="center">
          {iconText && (
            <Text fontSize="$6" fontWeight="bold">
              {iconText}
            </Text>
          )}
          <Text fontSize="$4" fontWeight="600">
            {label}
          </Text>
        </XStack>
      )}
    </Button>
  );
}
