import { authClient, captureSessionToken } from './authClient';
import { establishSession } from './session';
import { normalizeProvider } from '@/lib/auth/providerMatching';

export type CallbackParams = {
  /** One-time token minted by the API after the provider sign-in. */
  ott?: string;
  // NOTE: Value originates from URL params; validate before treating as an OAuthProvider.
  provider?: string;
  error?: string;
  error_description?: string;
};

export type CallbackResult =
  | { type: 'error'; message: string }
  | { type: 'redirect'; destination: { pathname: '/(tabs)' } };

/**
 * Finish an OAuth sign-in: exchange the one-time token for a bearer session.
 *
 * Profile side effects (auth_provider, last_login_at) happen on the server when the
 * session is created. There is no provider-mismatch guard: a verified email identifies one
 * account regardless of which method verified it, and the server links Google to it.
 */
export const handleAuthCallback = async (params: CallbackParams): Promise<CallbackResult> => {
  if (params.error) {
    const description = params.error_description ? `: ${params.error_description}` : '';
    return { type: 'error', message: `${params.error}${description}` };
  }

  if (!params.ott) {
    return { type: 'error', message: 'Missing authorization code' };
  }

  const provider = normalizeProvider(params.provider);
  if (!provider) {
    return { type: 'error', message: 'Missing provider information' };
  }

  if (provider !== 'google' && provider !== 'apple') {
    return { type: 'error', message: 'Unsupported OAuth provider' };
  }

  // The one-time token is single-use, and on Android both the auth session result and the
  // callback route can deliver it. Share one exchange per token.
  const ott = params.ott;
  let exchange = exchangesInFlight.get(ott);
  if (!exchange) {
    exchange = exchangeOneTimeToken(ott).finally(() => exchangesInFlight.delete(ott));
    exchangesInFlight.set(ott, exchange);
  }
  return exchange;
};

const exchangesInFlight = new Map<string, Promise<CallbackResult>>();

const exchangeOneTimeToken = async (ott: string): Promise<CallbackResult> => {
  try {
    const session = captureSessionToken();
    const { data, error } = await authClient.oneTimeToken.verify(
      { token: ott },
      { onSuccess: session.onSuccess }
    );
    if (error) {
      return { type: 'error', message: error.message || 'Failed to complete authentication' };
    }
    await establishSession(session.token ?? data?.session?.token);
  } catch (error) {
    return {
      type: 'error',
      message: error instanceof Error ? error.message : 'Failed to complete authentication',
    };
  }

  // All successful auth redirects directly to dashboard
  return { type: 'redirect', destination: { pathname: '/(tabs)' } };
};
