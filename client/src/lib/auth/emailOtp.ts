import { authClient, captureSessionToken } from './authClient';
import { establishSession } from './session';

export type OtpErrorCode =
  | 'no_account'
  | 'rate_limited'
  | 'invalid_code'
  | 'captcha_failed'
  | 'unknown';

export interface OtpResult {
  success: boolean;
  code?: OtpErrorCode;
  /** Raw server message, for logging only — never render this to the user. */
  message?: string;
}

/** The parts of a Better Auth client error that classification needs. */
export interface OtpError {
  code?: string;
  status?: number;
  message?: string;
}

const INVALID_CODE_CODES = new Set(['INVALID_OTP', 'OTP_EXPIRED', 'TOO_MANY_ATTEMPTS']);
const CAPTCHA_CODES = new Set(['MISSING_RESPONSE', 'VERIFICATION_FAILED']);

/**
 * Map a Better Auth error to what the UI can say about it. Anything unrecognised falls
 * through to 'unknown' and the caller shows a generic message rather than guessing.
 */
export const classifyOtpError = (error: OtpError | null): OtpErrorCode => {
  if (!error) return 'unknown';

  const code = error.code ?? '';
  const message = (error.message ?? '').toLowerCase();

  if (CAPTCHA_CODES.has(code) || message.includes('captcha')) return 'captcha_failed';
  if (code === 'NO_ACCOUNT') return 'no_account';
  if (error.status === 429) return 'rate_limited';
  if (INVALID_CODE_CODES.has(code)) return 'invalid_code';

  return 'unknown';
};

const toResult = (error: OtpError | null): OtpResult => {
  if (!error) return { success: true };
  console.error('Email OTP error:', error.code ?? error.status, error.message);
  return { success: false, code: classifyOtpError(error), message: error.message };
};

const toUnexpectedResult = (error: unknown): OtpResult => ({
  success: false,
  code: 'unknown',
  message: error instanceof Error ? error.message : 'Unknown error occurred',
});

const sendCode = async (
  email: string,
  intent: 'login' | 'register',
  captchaToken?: string
): Promise<OtpResult> => {
  try {
    const { error } = await authClient.emailOtp.sendVerificationOtp(
      { email, type: 'sign-in' },
      { headers: { 'x-captcha-response': captchaToken ?? '', 'x-otp-intent': intent } }
    );
    return toResult(error);
  } catch (error) {
    return toUnexpectedResult(error);
  }
};

/**
 * Send a code to an EXISTING account. Never creates a user — an unknown address
 * comes back as `no_account` and no email is sent.
 */
export const sendLoginCode = ({
  email,
  captchaToken,
}: {
  email: string;
  captchaToken?: string;
}): Promise<OtpResult> => sendCode(email, 'login', captchaToken);

/**
 * Send a code for a NEW account. The account is created when the code is verified, so an
 * abandoned registration leaves nothing behind; the display name goes with `verifyCode`.
 */
export const sendRegisterCode = ({
  email,
  captchaToken,
}: {
  email: string;
  captchaToken?: string;
}): Promise<OtpResult> => sendCode(email, 'register', captchaToken);

/**
 * Exchange the emailed code for a session. `displayName` is used only when this sign-in
 * creates the account (the server sanitizes it: trimmed, ≤ 80 chars, empty → none).
 */
export const verifyCode = async ({
  email,
  token,
  displayName,
}: {
  email: string;
  token: string;
  displayName?: string;
}): Promise<OtpResult> => {
  try {
    const name = displayName?.trim();
    const session = captureSessionToken();
    const { data, error } = await authClient.signIn.emailOtp(
      { email, otp: token, ...(name ? { name } : {}) },
      { onSuccess: session.onSuccess }
    );
    if (error) return toResult(error);
    await establishSession(session.token ?? data?.token);
    return { success: true };
  } catch (error) {
    return toUnexpectedResult(error);
  }
};
