import { Fragment, useEffect, type PropsWithChildren } from 'react';
import { Platform, ActivityIndicator, View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TamaguiProvider, Theme } from 'tamagui';
import { StatusBar } from 'expo-status-bar';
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
import { appOptions } from '@/configureApp';
import { AppQueryProvider } from '@/lib/queryClient';
import { installWebFonts } from '@/lib/webFonts';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Spinner } from '@/components/ui';
import '@/lib/i18n'; // Initialize i18n at startup

installWebFonts();

// Native only: the bundled expo-google-fonts TTFs, one font-family per weight,
// mapped by Tamagui's `face` config. Web never uses these families (it uses the
// fonts from `lib/webFonts`), so it passes an empty map: nothing is downloaded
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

/** Waits for the saved settings, then lets the host app's identity (if any) decide what to show. */
function StartupGate({ children }: PropsWithChildren) {
  const hasHydratedSettings = useSettingsStore((s) => s.hasHydrated);
  const IdentityGate = appOptions().identity?.Gate ?? Fragment;

  if (!hasHydratedSettings) return <Spinner size="large" />;
  return <IdentityGate>{children}</IdentityGate>;
}

export default function RootLayout() {
  const theme = useSettingsStore((s) => s.theme);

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
  // blocks; `lib/webFonts` swaps the typefaces in (display=swap).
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
            <StartupGate>
              <Stack screenOptions={{ headerShown: false }} />
            </StartupGate>
            <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
          </Theme>
        </TamaguiProvider>
      </AppQueryProvider>
    </GestureHandlerRootView>
  );
}
