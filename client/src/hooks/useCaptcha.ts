import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Captcha state for an auth screen: the token to send with the request, and the message to
 * show when there isn't one.
 *
 * Every auth screen needs the same three things — hold the token, clear the stale failure
 * once a fresh token arrives, and report Cloudflare's error code rather than a generic
 * "verification failed". Keeping that in one place stops the four screens from drifting.
 */
export function useCaptcha() {
  const { t } = useTranslation();
  const [token, setToken] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  // Turnstile re-issues a token when one expires, so a success after a failure has to clear
  // the old code — otherwise the screen keeps blaming an error that no longer applies.
  const onToken = useCallback((next: string | null) => {
    setToken(next);
    if (next) setErrorCode(null);
  }, []);

  const errorMessage = useCallback(
    () =>
      errorCode
        ? t('auth.otp.error.captchaCode', { code: errorCode })
        : t('auth.otp.error.captcha'),
    [errorCode, t]
  );

  return { token, onToken, onError: setErrorCode, errorMessage };
}
