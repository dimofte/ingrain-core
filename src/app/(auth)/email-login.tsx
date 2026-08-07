import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Text, YStack } from 'tamagui';
import { Spinner, TurnstileWidget } from '@/components/ui';
import { signInWithEmail } from '@/lib/auth/emailLogin';
import { useCaptcha } from '@/hooks/useCaptcha';

export default function EmailLoginScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const captcha = useCaptcha();

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();

    setError('');

    if (!trimmedEmail || !password) {
      setError(t('auth.login.error.missingFields'));
      return;
    }
    if (!captcha.token) {
      setError(captcha.errorMessage());
      return;
    }

    setIsLoading(true);

    try {
      const result = await signInWithEmail({
        email: trimmedEmail,
        password,
        captchaToken: captcha.token,
      });

      if (!result.success) {
        setError(t('auth.login.error.invalidCredentials'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="email-login-container"
      data-testid="email-login-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.login.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.login.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Label htmlFor="email-input" color="$color">
            {t('auth.login.email.label')}
          </Label>
          <Input
            id="email-input"
            placeholder={t('auth.login.email.placeholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            disabled={isLoading}
            testID="email-input"
            data-testid="email-input"
            accessibilityLabel={t('auth.login.email.label')}
          />
        </YStack>

        <YStack gap="$2">
          <Label htmlFor="password-input" color="$color">
            {t('auth.login.password.label')}
          </Label>
          <Input
            id="password-input"
            placeholder={t('auth.login.password.placeholder')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="password"
            disabled={isLoading}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            testID="password-input"
            data-testid="password-input"
            accessibilityLabel={t('auth.login.password.label')}
          />
        </YStack>

        <TurnstileWidget onToken={captcha.onToken} onError={captcha.onError} />

        <Button
          onPress={handleSubmit}
          disabled={isLoading}
          backgroundColor="$primary"
          color="$textInverse"
          // Tamagui's default Button hover lightens the background to near-white, which
          // erases a filled primary button. Pin both states explicitly.
          hoverStyle={{ backgroundColor: '$primaryDark', borderColor: '$primaryDark' }}
          pressStyle={{ backgroundColor: '$primaryDark', borderColor: '$primaryDark' }}
          testID="login-button"
          data-testid="login-button"
          accessibilityLabel={t('auth.login.button')}>
          {t('auth.login.button')}
        </Button>

        {isLoading ? <Spinner size="small" message={t('auth.login.loading')} /> : null}

        {error ? (
          <Text
            color="$red10"
            textAlign="center"
            testID="feedback-error"
            data-testid="feedback-error">
            {error}
          </Text>
        ) : null}
      </YStack>
    </YStack>
  );
}
