import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, H1, Input, Label, Text, YStack } from 'tamagui';
import { Spinner, TurnstileWidget } from '@/components/ui';
import { useCaptcha } from '@/hooks/useCaptcha';
import {
  sendLoginCode,
  sendRegisterCode,
  verifyCode,
  type OtpErrorCode,
} from '@/lib/auth/emailOtp';
import {
  clearCooldown,
  evaluateCooldown,
  readCooldown,
  recordSend,
  writeCooldown,
} from '@/lib/auth/otpCooldown';

const ERROR_KEYS: Record<OtpErrorCode, string> = {
  no_account: 'auth.otp.error.noAccount',
  rate_limited: 'auth.otp.error.rateLimited',
  invalid_code: 'auth.otp.error.invalidCode',
  captcha_failed: 'auth.otp.error.captcha',
  unknown: 'auth.otp.error.generic',
};

/**
 * Shared code-entry screen for both the login and register flows.
 *
 * Reached with ?email=&mode=login|register (+ &name= for register). The account is created
 * when a register code is VERIFIED, not when it is sent, so in register mode the display
 * name goes with the verification and a resend must keep the register intent (a login
 * resend would be refused: the account does not exist yet).
 */
export default function VerifyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const {
    email = '',
    mode,
    name,
  } = useLocalSearchParams<{ email?: string; mode?: string; name?: string }>();
  const isRegister = mode === 'register';

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const captcha = useCaptcha();

  // Poll the persisted ladder once a second so the countdown survives a reload.
  const refreshCooldown = useCallback(async () => {
    const state = await readCooldown(email);
    const decision = evaluateCooldown(state, Date.now());
    setWaitSeconds(decision.allowed ? 0 : Math.ceil(decision.waitMs / 1000));
  }, [email]);

  useEffect(() => {
    refreshCooldown();
    const interval = setInterval(refreshCooldown, 1000);
    return () => clearInterval(interval);
  }, [refreshCooldown]);

  const handleVerify = async () => {
    const trimmed = code.trim();
    setError('');

    if (trimmed.length !== 6) {
      setError(t('auth.otp.error.missingCode'));
      return;
    }

    setIsVerifying(true);
    try {
      const result = await verifyCode({
        email,
        token: trimmed,
        displayName: isRegister ? name : undefined,
      });
      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }
      // verifyCode has stored the session and signed the app in.
      await clearCooldown(email);
      router.replace('/(tabs)');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError('');

    // Only resend needs a token: captcha covers sending a code, not verifying one.
    if (!captcha.token) {
      setError(captcha.errorMessage());
      return;
    }

    const state = await readCooldown(email);
    const decision = evaluateCooldown(state, Date.now());

    if (!decision.allowed) {
      setError(
        t(decision.hardStopped ? 'auth.otp.error.hardStopped' : 'auth.otp.error.rateLimited')
      );
      return;
    }

    setIsResending(true);
    try {
      const send = isRegister ? sendRegisterCode : sendLoginCode;
      const result = await send({ email, captchaToken: captcha.token });
      if (!result.success) {
        setError(t(ERROR_KEYS[result.code ?? 'unknown']));
        return;
      }
      await writeCooldown(email, recordSend(state, Date.now()));
      await refreshCooldown();
    } finally {
      setIsResending(false);
    }
  };

  return (
    <YStack
      flex={1}
      padding="$6"
      justifyContent="center"
      backgroundColor="$background"
      gap="$4"
      testID="verify-container"
      data-testid="verify-container">
      <H1 color="$color" textAlign="center" marginBottom="$2">
        {t('auth.otp.verify.title')}
      </H1>

      <Text color="$textMuted" textAlign="center" marginBottom="$4">
        {t('auth.otp.verify.subtitle', { email })}
      </Text>

      <YStack gap="$3" maxWidth={420} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Label htmlFor="code-input" color="$color">
            {t('auth.otp.code.label')}
          </Label>
          <Input
            id="code-input"
            placeholder={t('auth.otp.code.placeholder')}
            value={code}
            onChangeText={(next) => setCode(next.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            disabled={isVerifying}
            returnKeyType="done"
            onSubmitEditing={handleVerify}
            testID="code-input"
            data-testid="code-input"
            accessibilityLabel={t('auth.otp.code.label')}
          />
        </YStack>

        <Button
          onPress={handleVerify}
          disabled={isVerifying}
          backgroundColor="$primary"
          color="$textInverse"
          // Tamagui's default Button hover lightens the background to near-white, which
          // erases a filled primary button. Pin both states explicitly.
          hoverStyle={{ backgroundColor: '$primaryDark', borderColor: '$primaryDark' }}
          pressStyle={{ backgroundColor: '$primaryDark', borderColor: '$primaryDark' }}
          testID="verify-button"
          data-testid="verify-button"
          accessibilityLabel={t('auth.otp.submit')}>
          {t('auth.otp.submit')}
        </Button>

        {isVerifying ? <Spinner size="small" message={t('auth.otp.verifying')} /> : null}

        <TurnstileWidget onToken={captcha.onToken} onError={captcha.onError} />

        <Button
          chromeless
          onPress={handleResend}
          disabled={waitSeconds > 0 || isResending}
          color="$textMuted"
          testID="resend-button"
          data-testid="resend-button"
          accessibilityLabel={t('auth.otp.resend')}>
          {waitSeconds > 0
            ? t('auth.otp.resendIn', { seconds: waitSeconds })
            : t('auth.otp.resend')}
        </Button>

        <Text
          color="$textMuted"
          textAlign="center"
          onPress={() => router.replace('/(auth)')}
          cursor="pointer"
          testID="change-email-link"
          data-testid="change-email-link">
          {t('auth.otp.changeEmail')}
        </Text>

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
