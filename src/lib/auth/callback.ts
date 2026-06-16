import { supabase } from '@/lib/supabase';
import { exchangeCodeForSession, type OAuthProvider } from '@/lib/auth/oauth';
import {
  normalizeProvider,
  isMeaningfulProvider,
  isProviderLinkedToUser,
} from '@/lib/auth/providerMatching';

type CallbackParams = {
  code?: string;
  // NOTE: Value originates from URL params; validate before treating as an OAuthProvider.
  provider?: string;
  error?: string;
  error_description?: string;
};

export type CallbackResult =
  | { type: 'error'; message: string }
  | {
      type: 'redirect';
      destination: { pathname: '/(tabs)' } | { pathname: '/(auth)'; params?: { error?: string } };
    };

const detectProviderMismatchByEmail = async (email: string, provider: OAuthProvider) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, auth_provider')
    .eq('email', email);

  if (error) {
    throw error;
  }

  const providersForEmail = (data ?? [])
    .map((row) => normalizeProvider(row.auth_provider))
    .filter((p): p is string => isMeaningfulProvider(p));

  const uniqueProviders = Array.from(new Set(providersForEmail));
  const providerNormalized = normalizeProvider(provider);

  return (
    uniqueProviders.length > 0 &&
    providerNormalized !== null &&
    !uniqueProviders.includes(providerNormalized)
  );
};

const ensureProfileHasProvider = async (userId: string, provider: OAuthProvider) => {
  const providerNormalized = normalizeProvider(provider);
  if (!providerNormalized) return;

  const { data, error } = await supabase
    .from('users')
    .select('auth_provider')
    .eq('id', userId)
    .single();

  if (error) {
    throw error;
  }

  const currentProvider = normalizeProvider(data?.auth_provider);

  if (currentProvider && currentProvider !== 'unknown') return;

  const { error: updateError } = await supabase
    .from('users')
    .update({ auth_provider: providerNormalized })
    .eq('id', userId);

  if (updateError) {
    throw updateError;
  }
};

export const handleAuthCallback = async (params: CallbackParams): Promise<CallbackResult> => {
  if (params.error) {
    const description = params.error_description ? `: ${params.error_description}` : '';
    return { type: 'error', message: `${params.error}${description}` };
  }

  if (!params.code) {
    return { type: 'error', message: 'Missing authorization code' };
  }

  if (!params.provider) {
    return { type: 'error', message: 'Missing provider information' };
  }

  const providerNormalized = normalizeProvider(params.provider);
  if (!providerNormalized) {
    return { type: 'error', message: 'Missing provider information' };
  }

  if (providerNormalized !== 'google' && providerNormalized !== 'apple') {
    return { type: 'error', message: 'Unsupported OAuth provider' };
  }

  const provider: OAuthProvider = providerNormalized;

  const exchanged = await exchangeCodeForSession(params.code);
  if (!exchanged.success) {
    return { type: 'error', message: exchanged.error || 'Failed to complete authentication' };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    return { type: 'error', message: userError.message || 'Failed to load user session' };
  }

  if (user?.id) {
    // Ensure user profile has provider set
    try {
      await ensureProfileHasProvider(user.id, provider);
    } catch {
      // Best-effort; do not block authentication on profile update failures.
    }

    // Check for provider mismatch (user signed up with a different provider).
    // Skip the check when this provider is already linked to the signed-in user:
    // a legitimately linked account (e.g. email + google) may use either provider.
    const email = user.email?.trim();
    const providerAlreadyLinked = isProviderLinkedToUser(providerNormalized, user.identities);
    if (email && !providerAlreadyLinked) {
      try {
        const mismatch = await detectProviderMismatchByEmail(email, provider);
        if (mismatch) {
          await supabase.auth.signOut();
          return {
            type: 'redirect',
            destination: { pathname: '/(auth)', params: { error: 'provider_mismatch' } },
          };
        }
      } catch {
        // If mismatch detection fails, do not block authentication.
      }
    }

    // Best-effort last_login_at update; do not block if it fails.
    // Uses RPC to ensure server-side NOW() timestamp (not client time).
    try {
      await supabase.rpc('update_last_login', { p_user_id: user.id });
    } catch {
      // ignore
    }
  }

  // All successful auth redirects directly to dashboard
  return { type: 'redirect', destination: { pathname: '/(tabs)' } };
};
