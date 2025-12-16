import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text } from 'tamagui';
import { Spinner } from '@/components/ui/Spinner';
import { useTranslation } from 'react-i18next';
import { handleAuthCallback } from '@/lib/auth/callback';

/**
 * OAuth callback route.
 *
 * Handles the redirect after OAuth provider authentication.
 * Extracts the code from URL params, exchanges it for a session,
 * and redirects based on the flow (signup → onboarding, login → tabs).
 *
 * For login flow, checks for provider mismatch and signs out if detected.
 */
export default function AuthCallback() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    flow?: 'login' | 'signup';
    // TODO - Apple login: Narrow this type again when Apple OAuth is re-enabled.
    provider?: string;
    error?: string;
    error_description?: string;
  }>();

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const result = await handleAuthCallback(params);
      if (result.type === 'error') {
        setError(result.message);
        return;
      }
      const { destination } = result;
      if (destination.pathname === '/(auth)/login') {
        router.replace({ pathname: destination.pathname, params: destination.params });
        return;
      }
      router.replace(destination.pathname);
    };

    handleCallback();
  }, [params, router]);

  if (error) {
    return (
      <View flex={1} justifyContent="center" alignItems="center" padding="$4">
        <Text color="$red10" fontSize="$5" textAlign="center">
          {t('auth.callback.errorTitle')}
        </Text>
        <Text color="$gray11" fontSize="$4" textAlign="center" marginTop="$2">
          {error}
        </Text>
        <Text
          color="$blue10"
          fontSize="$4"
          marginTop="$6"
          onPress={() => router.replace('/(auth)/login')}
          cursor="pointer">
          {t('auth.callback.returnToLogin')}
        </Text>
      </View>
    );
  }

  return (
    <View flex={1} justifyContent="center" alignItems="center">
      <Spinner size="large" />
      <Text color="$gray11" fontSize="$4" marginTop="$4">
        Completing authentication...
      </Text>
    </View>
  );
}
