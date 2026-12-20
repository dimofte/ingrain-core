import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Text, XStack, YStack } from 'tamagui';
import { Spinner, TurnstileWidget } from '@/components/ui';
import { sendRegisterCode, type OtpErrorCode } from '@/lib/auth/emailOtp';
import { evaluateCooldown, readCooldown, recordSend, writeCooldown } from '@/lib/auth/otpCooldown';
import { useCaptcha } from '@/hooks/useCaptcha';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ERROR_KEYS: Record<OtpErrorCode, string> = {
  no_account: 'auth.otp.error.noAccount',
  rate_limited: 'auth.otp.error.rateLimited',
  invalid_code: 'auth.otp.error.invalidCode',
  captcha_failed: 'auth.otp.error.captcha',
  unknown: 'auth.otp.error.generic',
};

/**
 * Account creation.
 *
 * This is the only screen that can create a user. Email and name are both required here;
 * Google signups still arrive with no name of our choosing, so nothing downstream may
 * assume display_name is present.
 */
export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const captcha = useCaptcha();

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    setError('');

    if (!trimmedEmail) {
      setError(t('auth.otp.error.missingEmail'));
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError(t('auth.otp.error.invalidEmail'));
      return;
    }
    if (!name.trim()) {
      setError(t('auth.register.error.missingName'));
      return;
    }

    // Checked last: the user can fix their own fields, but an unsolved challenge is not
    // something they can act on, so it should not mask a real validation error.
    if (!captcha.token) {
      setError(captcha.errorMessage());
      return;
    }

    const state = await readCooldown(trimmedEmail);
    const decision = evaluateCooldown(state, Date.now());
    if (!decision.allowed) {
      setError(
        t(decision.hardStopped ? 'auth.otp.error.hardStopped' : 'auth.otp.error.rateLimited')
      );
      return;
    }

    setIsSending(true);
    try {
      const result = await sendRegisterCode({
        email: trimmedEmail,
        captchaToken: captcha.token,
      });

      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }

      await writeCooldown(trimmedEmail, recordSend(state, Date.now()));
      router.push({
        pathname: '/(auth)/verify',
        // The account is created when the code is verified, so the name travels with it.
        params: { email: trimmedEmail, mode: 'register', name: name.trim() },
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="register-container"
      data-testid="register-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.register.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.register.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Label htmlFor="email-input" color="$color">
            {t('auth.otp.email.label')}
          </Label>
          <Input
            id="email-input"
            placeholder={t('auth.otp.email.placeholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            disabled={isSending}
            testID="email-input"
            data-testid="email-input"
            accessibilityLabel={t('auth.otp.email.label')}
          />
        </YStack>

        <YStack gap="$2">
          <Label htmlFor="name-input" color="$color">
            {t('auth.register.name.label')}
          </Label>
          <Input
            id="name-input"
            placeholder={t('auth.register.name.placeholder')}
            value={name}
            onChangeText={setName}
            maxLength={80}
            disabled={isSending}
            testID="name-input"
            data-testid="name-input"
            accessibilityLabel={t('auth.register.name.label')}
          />
        </YStack>

        <TurnstileWidget onToken={captcha.onToken} onError={captcha.onError} />

        <Button
          onPress={handleSubmit}
          disabled={isSending}
          backgroundColor="$primary"
          color="$textInverse"
          // Tamagui's default Button hover lightens the background to near-white, which
          // erases a filled primary button. Pin both states explicitly.
          hoverStyle={{ backgroundColor: '$primaryDark', borderColor: '$primaryDark' }}
          pressStyle={{ backgroundColor: '$primaryDark', borderColor: '$primaryDark' }}
          testID="send-code-button"
          data-testid="send-code-button"
          accessibilityLabel={t('auth.otp.send')}>
          {t('auth.otp.send')}
        </Button>

        {isSending ? <Spinner size="small" message={t('auth.otp.sending')} /> : null}

        {error ? (
          <Text
            color="$red10"
            textAlign="center"
            testID="feedback-error"
            data-testid="feedback-error">
            {error}
          </Text>
        ) : null}

        <XStack justifyContent="center" gap="$2" marginTop="$3">
          <Text color="$textMuted">{t('auth.register.haveAccount')}</Text>
          <Text
            color="$primary"
            onPress={() => router.replace('/(auth)')}
            cursor="pointer"
            testID="signin-link"
            data-testid="signin-link">
            {t('auth.register.signIn')}
          </Text>
        </XStack>
      </YStack>
    </YStack>
  );
}
