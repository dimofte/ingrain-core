import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { TamaguiProvider, Theme } from 'tamagui';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { StatusBar } from 'expo-status-bar';

import config from '../tamagui.config';
import { queryClient, asyncStoragePersister } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { supabase } from '@/lib/supabase';

function AuthGuard({ children }: { children: React.ReactNode }) {
	const segments = useSegments();
	const router = useRouter();
	const { isAuthenticated, isLoading } = useAuthStore();

	useEffect(() => {
		if (isLoading) return;

		const inAuthGroup = segments[0] === '(auth)';

		if (!isAuthenticated && !inAuthGroup) {
			// Redirect to login if not authenticated
			router.replace('/(auth)/login');
		} else if (isAuthenticated && inAuthGroup) {
			// Redirect to home if authenticated but on auth screen
			router.replace('/(tabs)');
		}
	}, [isAuthenticated, isLoading, segments]);

	return <>{children}</>;
}

export default function RootLayout() {
	const theme = useSettingsStore((s) => s.theme);
	const setSession = useAuthStore((s) => s.setSession);
	const setUser = useAuthStore((s) => s.setUser);
	const setLoading = useAuthStore((s) => s.setLoading);

	// Listen for auth state changes
	useEffect(() => {
		// Check current session on mount
		supabase.auth.getSession().then(({ data: { session } }) => {
			setSession(session);
			setUser(session?.user ?? null);
			setLoading(false);
		});

		// Subscribe to auth changes
		const { data: { subscription } } = supabase.auth.onAuthStateChange(
			(_event, session) => {
				setSession(session);
				setUser(session?.user ?? null);
			}
		);

		return () => subscription.unsubscribe();
	}, []);

	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={{ persister: asyncStoragePersister }}
		>
			<TamaguiProvider config={config}>
				<Theme name={theme === 'system' ? 'dark' : theme}>
					<AuthGuard>
						<Stack screenOptions={{ headerShown: false }} />
					</AuthGuard>
					<StatusBar style={theme === 'light' ? 'dark' : 'light'} />
				</Theme>
			</TamaguiProvider>
		</PersistQueryClientProvider>
	);
}
