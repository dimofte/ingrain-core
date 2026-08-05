import { supabase } from '@/lib/supabase';

interface EmailLoginOptions {
  email: string;
  password: string;
  /** Required whenever auth.captcha is enabled — GoTrue rejects tokenless sign-ins. */
  captchaToken?: string;
}

interface EmailLoginResult {
  success: boolean;
  error?: string;
}

export const signInWithEmail = async ({
  email,
  password,
  captchaToken,
}: EmailLoginOptions): Promise<EmailLoginResult> => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    });

    if (error) {
      console.error('Email sign-in error:', error);
      return { success: false, error: error.message };
    }

    if (!data.session) {
      return { success: false, error: 'No session returned from Supabase.' };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected email sign-in error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};
