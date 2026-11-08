import { authClient, captureSessionToken } from './authClient';
import { establishSession } from './session';

interface EmailLoginOptions {
  email: string;
  password: string;
  /** Required: the API's captcha plugin covers password sign-in. */
  captchaToken?: string;
}

interface EmailLoginResult {
  success: boolean;
  error?: string;
}

/**
 * Email + password sign-in. Dev/CI only (`/email-login`): the API enables the route only
 * with `ENABLE_PASSWORD_LOGIN=true`, never in production.
 */
export const signInWithEmail = async ({
  email,
  password,
  captchaToken,
}: EmailLoginOptions): Promise<EmailLoginResult> => {
  try {
    const session = captureSessionToken();
    const { data, error } = await authClient.signIn.email(
      { email, password },
      { headers: { 'x-captcha-response': captchaToken ?? '' }, onSuccess: session.onSuccess }
    );

    if (error) {
      console.error('Email sign-in error:', error.code ?? error.status, error.message);
      return { success: false, error: error.message };
    }

    await establishSession(session.token ?? data?.token);
    return { success: true };
  } catch (error) {
    console.error('Unexpected email sign-in error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};
