import { useState, useEffect } from 'react';
import { YStack, Text, H1 } from 'tamagui';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SocialAuthButton } from '@/components/ui';
import { Spinner } from '@/components/ui/Spinner';
import { startOAuthFlow } from '@/lib/auth/oauth';
import { features } from '@/lib/config/features';

/**
 * Unified Auth Screen
 *
 * Single OAuth-only authentication screen that handles both signup and login.
 * OAuth providers (Google, Apple) automatically create accounts for new users
 * and authenticate returning users - no need for separate flows.
 */
export default function UnifiedAuthScreen() {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const params = useLocalSearchParams<{ error?: string }>();

  // Handle error from callback redirect (e.g., provider mismatch)
  useEffect(() => {
    if (params.error === 'provider_mismatch') {
      setError(t('auth.error.providerMismatch'));
    }
  }, [params.error, t]);

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError('');
    setIsLoading(true);

    try {
      const result = await startOAuthFlow({ provider });

      if (!result.success && result.error) {
        // Handle specific error cases
        if (result.error.includes('cancel') || result.error.includes('dismiss')) {
          setError(t('auth.error.oauthCancelled'));
        } else {
          setError(t('auth.error.oauthFailed'));
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <YStack flex={1} padding="$6" justifyContent="center" backgroundColor="$background" gap="$4">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.unified.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.unified.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={400} width="100%" alignSelf="center">
        {isLoading ? (
          <YStack alignItems="center" padding="$4">
            <Spinner size="large" />
          </YStack>
        ) : (
          <>
            <SocialAuthButton
              provider="google"
              onPress={() => handleOAuth('google')}
              testID="google-auth-button"
            />

            {features.appleAuth && (
              <SocialAuthButton
                provider="apple"
                onPress={() => handleOAuth('apple')}
                testID="apple-auth-button"
              />
            )}
          </>
        )}

        {error ? (
          <Text
            color="$red10"
            textAlign="center"
            testID="error-message"
            data-testid="error-message">
            {error}
          </Text>
        ) : null}
      </YStack>
    </YStack>
  );
}
