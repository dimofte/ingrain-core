import { supabase } from '@/lib/supabase';

export type OtpErrorCode =
  | 'no_account'
  | 'rate_limited'
  | 'invalid_code'
  | 'captcha_failed'
  | 'unknown';

export interface OtpResult {
  success: boolean;
  code?: OtpErrorCode;
  /** Raw GoTrue message, for logging only — never render this to the user. */
  message?: string;
}

export interface RegisterProfile {
  displayName?: string;
}

/**
 * GoTrue reports failures as prose, so matching is string-based and deliberately
 * conservative: anything unrecognised falls through to 'unknown' and the caller
 * shows a generic message rather than guessing.
 */
export const classifyOtpError = (
  error: { message?: string; status?: number } | null
): OtpErrorCode => {
  if (!error) return 'unknown';

  const message = (error.message ?? '').toLowerCase();

  if (message.includes('captcha')) return 'captcha_failed';
  if (message.includes('signups not allowed') || message.includes('otp_disabled')) {
    return 'no_account';
  }
  if (
    error.status === 429 ||
    message.includes('rate limit') ||
    message.includes('for security purposes')
  ) {
    return 'rate_limited';
  }
  if (message.includes('expired') || message.includes('invalid')) return 'invalid_code';

  return 'unknown';
};

const toResult = (error: { message?: string; status?: number } | null): OtpResult => {
  if (!error) return { success: true };
  console.error('Email OTP error:', error.message);
  return { success: false, code: classifyOtpError(error), message: error.message };
};

const toUnexpectedResult = (error: unknown): OtpResult => ({
  success: false,
  code: 'unknown',
  message: error instanceof Error ? error.message : 'Unknown error occurred',
});

/**
 * Send a code to an EXISTING account. Never creates a user — an unknown address
 * comes back as `no_account` and no email is sent.
 */
export const sendLoginCode = async ({
  email,
  captchaToken,
}: {
  email: string;
  captchaToken?: string;
}): Promise<OtpResult> => {
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, captchaToken },
    });
    return toResult(error);
  } catch (error) {
    return toUnexpectedResult(error);
  }
};

/**
 * Send a code AND create the account.
 *
 * The profile lands in `raw_user_meta_data`, which `handle_new_user()` sanitizes before
 * writing to public.users — nothing here is trusted server-side. Note GoTrue creates the
 * auth.users row when the code is SENT, not when it is verified, so an abandoned
 * registration leaves an unconfirmed row behind.
 */
export const sendRegisterCode = async ({
  email,
  profile,
  captchaToken,
}: {
  email: string;
  profile: RegisterProfile;
  captchaToken?: string;
}): Promise<OtpResult> => {
  try {
    const data: Record<string, string> = {};
    if (profile.displayName?.trim()) data.display_name = profile.displayName.trim();

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, captchaToken, data },
    });
    return toResult(error);
  } catch (error) {
    return toUnexpectedResult(error);
  }
};

/** Exchange the emailed code for a session. */
export const verifyCode = async ({
  email,
  token,
}: {
  email: string;
  token: string;
}): Promise<OtpResult> => {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    if (error) return toResult(error);
    if (!data.session) {
      return { success: false, code: 'unknown', message: 'No session returned from Supabase.' };
    }
    return { success: true };
  } catch (error) {
    return toUnexpectedResult(error);
  }
};
