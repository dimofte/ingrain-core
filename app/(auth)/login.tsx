import { useState } from 'react';
import { YStack, XStack, Text, Input, Button, H1 } from 'tamagui';
import { Link } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const setSession = useAuthStore((s) => s.setSession);
    const setUser = useAuthStore((s) => s.setUser);

    const handleLogin = async () => {
        if (!email || !password) {
            setError('Please fill in all fields');
            return;
        }

        setLoading(true);
        setError('');

        const { data, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        setLoading(false);

        if (authError) {
            setError('Invalid email or password');
            return;
        }

        setSession(data.session);
        setUser(data.user);
    };

    return (
        <YStack
            flex={1}
            padding="$6"
            justifyContent="center"
            backgroundColor="$background"
            gap="$4"
        >
            <H1 color="$color" textAlign="center" marginBottom="$4">
                Welcome to eql
            </H1>

            <YStack gap="$3">
                <Input
                    placeholder="Email"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    data-testid="email-input"
                />

                <Input
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    data-testid="password-input"
                />

                {error ? (
                    <Text color="$error" textAlign="center" data-testid="error-toast">
                        {error}
                    </Text>
                ) : null}

                <Button
                    onPress={handleLogin}
                    disabled={loading}
                    backgroundColor="$primary"
                    color="white"
                    data-testid="login-button"
                >
                    {loading ? 'Signing in...' : 'Sign In'}
                </Button>
            </YStack>

            <XStack justifyContent="center" gap="$2" marginTop="$4">
                <Text color="$textMuted">Don&apos;t have an account?</Text>
                <Link href="/(auth)/signup" asChild>
                    <Text color="$primary" pressStyle={{ opacity: 0.7 }}>
                        Sign Up
                    </Text>
                </Link>
            </XStack>
        </YStack>
    );
}
