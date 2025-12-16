import { useState } from 'react';
import { YStack, XStack, Text, H1 } from 'tamagui';
import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SocialAuthButton } from '@/components/ui';
import { startOAuthFlow } from '@/lib/auth/oauth';

export default function SignupScreen() {
  const { t } = useTranslation();
  const [error, setError] = useState('');

  const handleOAuthSignup = async (provider: 'google' /* | 'apple' */) => {
    setError('');

    const result = await startOAuthFlow({
      provider,
      flow: 'signup',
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
        {t('auth.signup.title')}
      </H1>

      <YStack gap="$3" maxWidth={400} width="100%" alignSelf="center">
        <SocialAuthButton
          provider="google"
          onPress={() => handleOAuthSignup('google')}
          testID="google-signup-button"
        />

        {/*
          TODO - Apple login: Re-enable once Apple Developer setup + Supabase Apple provider are ready.
          <SocialAuthButton
            provider="apple"
            onPress={() => handleOAuthSignup('apple')}
            testID="apple-signup-button"
          />
        */}

        {error ? (
          <Text color="$red10" textAlign="center" data-testid="error-message">
            {error}
          </Text>
        ) : null}
      </YStack>

      <XStack justifyContent="center" gap="$2" marginTop="$4">
        <Text color="$textMuted">{t('auth.signup.login.prompt')}</Text>
        <Link href="/(auth)/login" asChild>
          <Text
            color="$primary"
            accessibilityLabel={t('auth.signup.login.link')}
            pressStyle={{ opacity: 0.7 }}>
            {t('auth.signup.login.link')}
          </Text>
        </Link>
      </XStack>
    </YStack>
  );
}
