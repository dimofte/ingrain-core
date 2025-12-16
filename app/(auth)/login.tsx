import { useState, useEffect } from 'react';
import { YStack, XStack, Text, H1 } from 'tamagui';
import { Link, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SocialAuthButton } from '@/components/ui';
import { startOAuthFlow } from '@/lib/auth/oauth';

export default function LoginScreen() {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const params = useLocalSearchParams<{ error?: string }>();

  // Handle provider mismatch error from callback redirect
  useEffect(() => {
    if (params.error === 'provider_mismatch') {
      setError(t('auth.error.providerMismatch'));
    }
  }, [params.error, t]);

  const handleOAuthLogin = async (provider: 'google' /* | 'apple' */) => {
    setError('');

    const result = await startOAuthFlow({
      provider,
      flow: 'login',
    });

    if (!result.success && result.error) {
      // Handle specific error cases
      if (result.error.includes('cancel') || result.error.includes('dismiss')) {
        setError(t('auth.error.oauthCancelled'));
      } else {
        setError(t('auth.error.oauthFailed'));
      }
    }
  };

  return (
    <YStack flex={1} padding="$6" justifyContent="center" backgroundColor="$background" gap="$4">
      <H1 color="$color" textAlign="center" marginBottom="$4">
        {t('auth.login.title')}
      </H1>

      <YStack gap="$3" maxWidth={400} width="100%" alignSelf="center">
        <SocialAuthButton
          provider="google"
          onPress={() => handleOAuthLogin('google')}
          testID="google-login-button"
        />

        {/*
          TODO - Apple login: Re-enable once Apple Developer setup + Supabase Apple provider are ready.
          <SocialAuthButton
            provider="apple"
            onPress={() => handleOAuthLogin('apple')}
            testID="apple-login-button"
          />
        */}

        {error ? (
          <Text color="$red10" textAlign="center" data-testid="error-message">
            {error}
          </Text>
        ) : null}
      </YStack>

      <XStack justifyContent="center" gap="$2" marginTop="$4">
        <Text color="$textMuted">{t('auth.login.signup.prompt')}</Text>
        <Link href="/(auth)/signup" asChild>
          <Text
            color="$primary"
            accessibilityLabel={t('auth.login.signup.link')}
            pressStyle={{ opacity: 0.7 }}>
            {t('auth.login.signup.link')}
          </Text>
        </Link>
      </XStack>
    </YStack>
  );
}
