import { useState } from 'react';
import { YStack, XStack, Text, Input, Button, H1 } from 'tamagui';
import { Link, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useTranslation } from 'react-i18next';

export default function SignupScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      setError(t('auth.signup.error.fields'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('auth.signup.error.mismatch'));
      return;
    }

    if (password.length < 8) {
      setError(t('auth.signup.error.weak'));
      return;
    }

    setLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    setLoading(false);

    if (authError) {
      if (authError.code === 'user_already_exists' || authError.code === 'email_exists') {
        setError(t('auth.signup.error.exists'));
        return;
      }

      if (authError.code === 'weak_password') {
        setError(t('auth.signup.error.weak'));
        return;
      }

      setError(t('auth.signup.error.generic'));
      return;
    }

    // Navigate to onboarding after successful signup
    router.replace('/(auth)/onboarding');
  };

  return (
    <YStack flex={1} padding="$6" justifyContent="center" backgroundColor="$background" gap="$4">
      <H1 color="$color" textAlign="center" marginBottom="$4">
        {t('auth.signup.title')}
      </H1>

      <YStack gap="$3">
        <Input
          placeholder={t('auth.signup.email.placeholder')}
          accessibilityLabel={t('auth.signup.email.placeholder')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          data-testid="email-input"
        />

        <Input
          placeholder={t('auth.signup.password.placeholder')}
          accessibilityLabel={t('auth.signup.password.placeholder')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          data-testid="password-input"
        />

        <Input
          placeholder={t('auth.signup.confirmPassword.placeholder')}
          accessibilityLabel={t('auth.signup.confirmPassword.placeholder')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          data-testid="confirm-password-input"
        />

        {error ? (
          <Text color="$error" textAlign="center" data-testid="error-toast">
            {error}
          </Text>
        ) : null}

        <Button
          onPress={handleSignup}
          accessibilityLabel={loading ? t('auth.signup.button.loading') : t('auth.signup.button')}
          disabled={loading}
          backgroundColor="$primary"
          color="white"
          data-testid="signup-button">
          {loading ? t('auth.signup.button.loading') : t('auth.signup.button')}
        </Button>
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
