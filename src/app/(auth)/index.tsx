import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Separator, Text, XStack, YStack } from 'tamagui';
import { SocialAuthButton, Spinner, TurnstileWidget } from '@/components/ui';
import { sendLoginCode, type OtpErrorCode } from '@/lib/auth/emailOtp';
import { evaluateCooldown, readCooldown, recordSend, writeCooldown } from '@/lib/auth/otpCooldown';
import { startOAuthFlow } from '@/lib/auth/oauth';
import { useCaptcha } from '@/hooks/useCaptcha';
import { features } from '@/lib/config/features';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ERROR_KEYS: Record<OtpErrorCode, string> = {
  no_account: 'auth.otp.error.noAccount',
  rate_limited: 'auth.otp.error.rateLimited',
  invalid_code: 'auth.otp.error.invalidCode',
  captcha_failed: 'auth.otp.error.captcha',
  unknown: 'auth.otp.error.generic',
};

/**
 * Unified auth entry.
 *
 * Email one-time code is the primary path; Google sits alongside it. This screen can
 * never create an account — `sendLoginCode` passes shouldCreateUser: false, so an
 * unknown address is bounced to the register screen instead.
 */
export default function UnifiedAuthScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const captcha = useCaptcha();

  const handleSendCode = async () => {
    const trimmed = email.trim();
    setError('');

    if (!trimmed) {
      setError(t('auth.otp.error.missingEmail'));
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError(t('auth.otp.error.invalidEmail'));
      return;
    }
    if (!captcha.token) {
      setError(captcha.errorMessage());
      return;
    }

    const state = await readCooldown(trimmed);
    const decision = evaluateCooldown(state, Date.now());
    if (!decision.allowed) {
      setError(
        t(decision.hardStopped ? 'auth.otp.error.hardStopped' : 'auth.otp.error.rateLimited')
      );
      return;
    }

    setIsSending(true);
    try {
      const result = await sendLoginCode({ email: trimmed, captchaToken: captcha.token });

      if (!result.success) {
        // No inline "create an account" link here — the permanent prompt sits just below.
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }

      await writeCooldown(trimmed, recordSend(state, Date.now()));
      router.push({ pathname: '/(auth)/verify', params: { email: trimmed, mode: 'login' } });
    } finally {
      setIsSending(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setError('');
    setIsOAuthLoading(true);

    try {
      const result = await startOAuthFlow({ provider });
      if (!result.success && result.error) {
        const cancelled = result.error.includes('cancel') || result.error.includes('dismiss');
        setError(t(cancelled ? 'auth.error.oauthCancelled' : 'auth.error.oauthFailed'));
      }
    } finally {
      setIsOAuthLoading(false);
    }
  };

  const goToRegister = () =>
    router.push({ pathname: '/(auth)/register', params: { email: email.trim() } });

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="auth-container"
      data-testid="auth-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.unified.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.unified.subtitle')}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <TurnstileWidget onToken={captcha.onToken} onError={captcha.onError} />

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
            returnKeyType="go"
            onSubmitEditing={handleSendCode}
            testID="email-input"
            data-testid="email-input"
            accessibilityLabel={t('auth.otp.email.label')}
          />
        </YStack>

        <Button
          onPress={handleSendCode}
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

        <XStack justifyContent="center" gap="$2">
          <Text color="$textMuted">{t('auth.unified.noAccountPrompt')}</Text>
          <Text
            color="$primary"
            onPress={goToRegister}
            cursor="pointer"
            testID="register-link"
            data-testid="register-link">
            {t('auth.unified.createAccount')}
          </Text>
        </XStack>

        <XStack alignItems="center" gap="$3" marginVertical="$2">
          <Separator flex={1} />
          <Text color="$textMuted">{t('auth.unified.dividerOr')}</Text>
          <Separator flex={1} />
        </XStack>

        {isOAuthLoading ? (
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
      </YStack>
    </YStack>
  );
}
