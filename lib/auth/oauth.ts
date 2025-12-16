import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from '../supabase';

// TODO - Apple login: Add 'apple' back once Apple Developer setup + Supabase provider are ready.
export type OAuthProvider = 'google' /* | 'apple' */;
export type OAuthFlow = 'login' | 'signup';

interface OAuthOptions {
  provider: OAuthProvider;
  flow: OAuthFlow;
}

interface OAuthResult {
  success: boolean;
  error?: string;
}

/**
 * Build the OAuth redirect URL for the callback route.
 *
 * Format: /auth/callback?flow=login|signup&provider=google
 * TODO - Apple login: Update format to include provider=apple when re-enabled.
 */
const buildRedirectUrl = (flow: OAuthFlow, provider: OAuthProvider): string => {
  const baseUrl = Linking.createURL('/');
  const callbackPath = 'auth/callback';
  const queryParams = `flow=${flow}&provider=${provider}`;

  // On web, use the current origin
  if (Platform.OS === 'web') {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/${callbackPath}?${queryParams}`;
  }

  // On native, use Expo Linking
  return `${baseUrl}${callbackPath}?${queryParams}`;
};

/**
 * Start OAuth flow with the specified provider.
 *
 * On web: Supabase handles the redirect automatically
 * On native: Opens OAuth URL via WebBrowser.openAuthSessionAsync
 */
export const startOAuthFlow = async ({
  provider,
  flow,
}: OAuthOptions): Promise<OAuthResult> => {
  try {
    const redirectTo = buildRedirectUrl(flow, provider);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        skipBrowserRedirect: Platform.OS !== 'web',
      },
    });

    if (error) {
      console.error('OAuth error:', error);
      return {
        success: false,
        error: error.message,
      };
    }

    // On native, open the OAuth URL in the browser
    if (Platform.OS !== 'web' && data?.url) {
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

      if (result.type === 'cancel') {
        return {
          success: false,
          error: 'OAuth flow was cancelled',
        };
      }

      if (result.type === 'dismiss') {
        return {
          success: false,
          error: 'OAuth flow was dismissed',
        };
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected OAuth error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};

/**
 * Exchange OAuth code for session.
 *
 * Called by the callback route after OAuth redirect.
 */
export const exchangeCodeForSession = async (code: string): Promise<OAuthResult> => {
  try {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error('Code exchange error:', error);
      return {
        success: false,
        error: error.message,
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected code exchange error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};
