import { supabase } from '@/lib/supabase';
import { exchangeCodeForSession, type OAuthProvider } from '@/lib/auth/oauth';
import { normalizeProvider } from '@/lib/auth/providerMatching';

type CallbackParams = {
  code?: string;
  // NOTE: Value originates from URL params; validate before treating as an OAuthProvider.
  provider?: string;
  error?: string;
  error_description?: string;
};

export type CallbackResult =
  | { type: 'error'; message: string }
  | { type: 'redirect'; destination: { pathname: '/(tabs)' } };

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

    // No provider-mismatch guard: a verified email identifies one account regardless of
    // which method verified it, and Supabase links the identities. `auth_provider` is now
    // a record of which method created the account, not a constraint. The old guard signed
    // out anyone who registered by email and later tapped Google, with no way to link.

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
