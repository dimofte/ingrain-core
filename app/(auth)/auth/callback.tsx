import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text } from 'tamagui';
import { Spinner } from '@/components/ui/Spinner';
import { exchangeCodeForSession, type OAuthFlow, type OAuthProvider } from '@/lib/auth/oauth';
import { supabase } from '@/lib/supabase';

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
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    flow?: OAuthFlow;
    provider?: OAuthProvider;
  }>();

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const { code, flow, provider } = params;

      // Validate required params
      if (!code) {
        setError('Missing authorization code');
        return;
      }

      if (!flow || !provider) {
        setError('Missing flow or provider information');
        return;
      }

      // Exchange code for session
      const result = await exchangeCodeForSession(code);

      if (!result.success) {
        setError(result.error || 'Failed to complete authentication');
        return;
      }

      // Redirect based on flow
      if (flow === 'signup') {
        // New user → onboarding
        router.replace('/(auth)/onboarding');
      } else if (flow === 'login') {
        // Returning user → check for provider mismatch
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user) {
            // Fetch user profile to check auth_provider
            const { data: profile, error: profileError } = await supabase
              .from('users')
              .select('auth_provider')
              .eq('id', user.id)
              .single();

            if (profileError) {
              console.error('Error fetching user profile:', profileError);
              // If we can't fetch profile, proceed to tabs (don't block login)
              router.replace('/(tabs)');
              return;
            }

            // Check for provider mismatch
            if (profile?.auth_provider && profile.auth_provider !== provider) {
              // Provider mismatch detected - sign out and redirect to login with error
              await supabase.auth.signOut();
              router.replace('/(auth)/login?error=provider_mismatch');
              return;
            }
          }
        } catch (err) {
          console.error('Error checking provider mismatch:', err);
          // On error, proceed to tabs (don't block login)
        }

        // No mismatch or first login → dashboard
        router.replace('/(tabs)');
      }
    };

    handleCallback();
  }, [params, router]);

  if (error) {
    return (
      <View flex={1} justifyContent="center" alignItems="center" padding="$4">
        <Text color="$red10" fontSize="$5" textAlign="center">
          Authentication Error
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
          Return to Login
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
