import { useEffect } from 'react';
import { Platform, ActivityIndicator, View, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TamaguiProvider, Theme } from 'tamagui';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useFonts, type FontSource } from 'expo-font';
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

import tamaguiConfig from '../../tamagui.config';
import { AppQueryProvider } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Spinner } from '@/components/ui';
import { useAuthSessionSync } from '@/hooks/useAuthSessionSync';
import '@/lib/i18n'; // Initialize i18n at startup

// Web typefaces: Tamagui uses the plain 'Inter' / 'Newsreader' families on web
// (see tamagui.config.ts), served by this Google Fonts stylesheet. One family
// with real CSS font-weights is needed here: expo-google-fonts registers one
// font-family per weight (Inter_400Regular, ...), which breaks CSS font-weight,
// and Tamagui's per-weight `face` map only applies on native.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const link = document.createElement('link');
  link.href =
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:wght@400;500;600&display=swap';
  link.rel = 'stylesheet';
  document.head.appendChild(link);
}

// Native only: the bundled expo-google-fonts TTFs, one font-family per weight,
// mapped by Tamagui's `face` config. Web never uses these families (it uses the
// Google Fonts <link> above), so it passes an empty map: nothing is downloaded
// and `useFonts` reports loaded at once. Loading them on web cost ~1.7 MB and,
// on Chromium, could block boot for up to 6 s (expo-font's fontfaceobserver
// timeout).
const BUNDLED_FONTS: Record<string, FontSource> =
  Platform.OS === 'web'
    ? {}
    : {
        Newsreader_400Regular,
        Newsreader_500Medium,
        Newsreader_600SemiBold,
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
        Inter_700Bold,
      };

const styles = StyleSheet.create({
  fontLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fffcf9',
  },
  gestureRoot: {
    flex: 1,
  },
});

// Complete OAuth session on web (must be called at module level)
WebBrowser.maybeCompleteAuthSession();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const segments = useSegments();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const hasHydratedSettings = useSettingsStore((s) => s.hasHydrated);

  useEffect(() => {
    if (isLoading || !hasHydratedSettings) return;

    const inAuthGroup = segments[0] === '(auth)';
    // Hidden dev/QA fixtures render standalone content and need no session.
    // 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY, together with the routes it
    // exempts — see docs/core/project-context.md.
    const isPublicFixture = segments[0] === 'test';

    if (!isAuthenticated && !inAuthGroup && !isPublicFixture) {
      // Redirect to unified auth screen if not authenticated
      router.replace('/(auth)');
      return;
    }

    // Authenticated users should not visit auth screens
    if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [hasHydratedSettings, isAuthenticated, isLoading, segments, router]);

  if (isLoading || !hasHydratedSettings) {
    return <Spinner size="large" />;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const theme = useSettingsStore((s) => s.theme);
  useAuthSessionSync();

  const [fontsLoaded, fontError] = useFonts(BUNDLED_FONTS);

  useEffect(() => {
    if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((error) => {
        console.warn('SW registration failed:', error);
      });
    }
  }, []);

  // Native: block on the bundled fonts only while they are still loading. If a
  // font fails to load, render anyway with system fallbacks instead of hanging
  // on the splash spinner forever. Web: BUNDLED_FONTS is empty, so this never
  // blocks; the Google Fonts <link> above swaps the typefaces in (display=swap).
  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.fontLoadingContainer}>
        <ActivityIndicator size="large" color="#d46349" />
      </View>
    );
  }

  return (
    // Outermost so pan gestures (ordering exercise) work on native.
    <GestureHandlerRootView style={styles.gestureRoot}>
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
    </GestureHandlerRootView>
  );
}
