import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { YStack, Spinner } from 'tamagui';

export default function Index() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center" backgroundColor="$background">
        <Spinner size="large" color="$primary" />
      </YStack>
    );
  }

  // Redirect based on auth state
  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  // Redirect to unified auth screen
  return <Redirect href="/(auth)" />;
}
