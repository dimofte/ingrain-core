import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { API_URL } from '@/lib/api/http';
import { handleAuthCallback } from './callback';

export type OAuthProvider = 'google' | 'apple';

interface OAuthOptions {
  provider: OAuthProvider;
}

interface OAuthResult {
  success: boolean;
  error?: string;
}

/**
 * The app URL the API sends the browser back to: /auth/callback?provider=…
 * (it appends `ott=…`, or `error=…`). No login/signup distinction: OAuth creates the account
 * on first sign-in.
 */
const buildAppCallbackUrl = (provider: OAuthProvider): string => {
  const query = `provider=${provider}`;

  // On web, use the current origin
  if (Platform.OS === 'web') {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/auth/callback?${query}`;
  }

  // On native, use Expo Linking (eql://auth/callback)
  return `${Linking.createURL('auth/callback')}?${query}`;
};

/** The API route that starts the provider's OAuth flow (a top-level navigation, never a fetch). */
export const buildOAuthStartUrl = (provider: OAuthProvider, appCallbackUrl: string): string =>
  `${API_URL}/v1/auth/oauth/start?provider=${provider}&redirect=${encodeURIComponent(appCallbackUrl)}`;

/**
 * Start OAuth flow with the specified provider.
 *
 * The flow runs through the API (`/v1/auth/oauth/start` → provider → API → app callback with
 * a one-time token) so the OAuth state cookie is always first-party on the API host.
 *
 * On web: navigates the page away; the callback route finishes sign-in.
 * On native: opens an auth session; its result URL is handled here, because the auth
 * session does not fire a deep-link event for the callback route.
 */
export const startOAuthFlow = async ({ provider }: OAuthOptions): Promise<OAuthResult> => {
  try {
    const appCallbackUrl = buildAppCallbackUrl(provider);
    const startUrl = buildOAuthStartUrl(provider, appCallbackUrl);

    if (Platform.OS === 'web') {
      window.location.assign(startUrl);
      return { success: true };
    }

    const result = await WebBrowser.openAuthSessionAsync(startUrl, appCallbackUrl);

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

    if (result.type !== 'success') {
      return { success: false, error: 'OAuth flow did not complete' };
    }

    const { queryParams } = Linking.parse(result.url);
    const param = (key: string) => {
      const value = queryParams?.[key];
      return typeof value === 'string' ? value : undefined;
    };
    const callback = await handleAuthCallback({
      ott: param('ott'),
      provider: param('provider'),
      error: param('error'),
      error_description: param('error_description'),
    });

    if (callback.type === 'error') {
      return { success: false, error: callback.message };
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
