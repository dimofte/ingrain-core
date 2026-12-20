import { useTranslation } from 'react-i18next';
import { Separator, Text, XStack, YStack } from 'tamagui';
import { SocialAuthButton, Spinner } from '@/components/ui';
import type { OAuthProvider } from '@/lib/auth/oauth';

interface OAuthOptionsProps {
  /** Providers to offer, in order (the API's enabled list, see `useAuthProviders`). */
  providers: readonly OAuthProvider[];
  /** An OAuth flow is running: show a spinner instead of the buttons. */
  loading: boolean;
  onSelect: (provider: OAuthProvider) => Promise<void>;
}

/** The "or" divider and one sign-in button per provider; nothing when there is none. */
export function OAuthOptions({ providers, loading, onSelect }: OAuthOptionsProps) {
  const { t } = useTranslation();
  if (providers.length === 0) return null;

  return (
    <>
      <XStack alignItems="center" gap="$3" marginVertical="$2">
        <Separator flex={1} />
        <Text color="$textMuted">{t('auth.unified.dividerOr')}</Text>
        <Separator flex={1} />
      </XStack>

      {loading ? (
        <YStack alignItems="center" padding="$4">
          <Spinner size="large" />
        </YStack>
      ) : (
        providers.map((provider) => (
          <SocialAuthButton
            key={provider}
            provider={provider}
            onPress={() => onSelect(provider)}
            testID={`${provider}-auth-button`}
          />
        ))
      )}
    </>
  );
}
