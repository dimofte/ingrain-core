import { useEffect } from 'react';
import { Platform, ActivityIndicator, View, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { TamaguiProvider, Theme } from 'tamagui';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useFonts } from 'expo-font';
import {
  Newsreader_400Regular,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
} from '@expo-google-fonts/newsreader';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

import tamaguiConfig from '../tamagui.config';
import { AppQueryProvider } from '../lib/queryClient';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { Spinner } from '@/components/ui';
import { useSupabaseAuthSync } from '@/hooks/useSupabaseAuthSync';
import '@/lib/i18n'; // Initialize i18n at startup

const styles = StyleSheet.create({
  fontLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fffcf9',
  },
});

// Complete OAuth session on web (must be called at module level)
WebBrowser.maybeCompleteAuthSession();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const segments = useSegments();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const hasCompletedOnboarding = useSettingsStore((s) => s.hasCompletedOnboarding);
  const hasHydratedSettings = useSettingsStore((s) => s.hasHydrated);

  useEffect(() => {
    if (isLoading || !hasHydratedSettings) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = inAuthGroup && segments[1] === 'onboarding';

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to unified auth screen if not authenticated
      router.replace('/(auth)');
      return;
    }

    if (!isAuthenticated && inOnboarding) {
      router.replace('/(auth)');
      return;
    }

    // Authenticated users should complete onboarding before accessing tabs
    if (isAuthenticated && !hasCompletedOnboarding && !inOnboarding) {
      router.replace('/(auth)/onboarding');
      return;
    }

    // Authenticated users should not visit auth screens (except onboarding if incomplete)
    if (isAuthenticated && inAuthGroup && (hasCompletedOnboarding || !inOnboarding)) {
      router.replace('/(tabs)');
    }
  }, [hasCompletedOnboarding, hasHydratedSettings, isAuthenticated, isLoading, segments, router]);

  if (isLoading || !hasHydratedSettings) {
    return <Spinner size="large" />;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const theme = useSettingsStore((s) => s.theme);
  useSupabaseAuthSync();

  const [fontsLoaded] = useFonts({
    Newsreader_400Regular,
    Newsreader_500Medium,
    Newsreader_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((error) => {
        console.warn('SW registration failed:', error);
      });
    }
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={styles.fontLoadingContainer}>
        <ActivityIndicator size="large" color="#d46349" />
      </View>
    );
  }

  return (
    <AppQueryProvider>
      <TamaguiProvider config={tamaguiConfig}>
        <Theme name={theme === 'system' ? 'dark' : theme}>
          <AuthGuard>
            <Stack screenOptions={{ headerShown: false }} />
          </AuthGuard>
          <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
        </Theme>
      </TamaguiProvider>
    </AppQueryProvider>
  );
}
