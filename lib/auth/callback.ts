import { supabase } from '@/lib/supabase';
import { exchangeCodeForSession, type OAuthProvider } from '@/lib/auth/oauth';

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
      destination:
        | { pathname: '/(auth)/onboarding' }
        | { pathname: '/(tabs)' }
        | { pathname: '/(auth)'; params?: { error?: string } };
    };

const normalizeProvider = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  return normalized;
};

const isMeaningfulProvider = (provider: string | null): provider is string =>
  !!provider && provider !== 'unknown';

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

    // Check for provider mismatch (user signed up with different provider)
    const email = user.email?.trim();
    if (email) {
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
    try {
      await supabase
        .from('users')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', user.id);
    } catch {
      // ignore
    }
  }

  // Check if user needs onboarding (new user without completed onboarding)
  // For now, direct all successful auth to tabs - onboarding can be handled separately
  // based on user profile data if needed
  const isNewUser = user?.created_at && Date.now() - new Date(user.created_at).getTime() < 60000;

  if (isNewUser) {
    return { type: 'redirect', destination: { pathname: '/(auth)/onboarding' } };
  }

  return { type: 'redirect', destination: { pathname: '/(tabs)' } };
};
