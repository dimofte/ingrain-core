import { useState } from 'react';
import { YStack, XStack, Text, Input, Button, H1 } from 'tamagui';
import { Link, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

export default function SignupScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSignup = async () => {
        if (!email || !password || !confirmPassword) {
            setError('Please fill in all fields');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters');
            return;
        }

        setLoading(true);
        setError('');

        const { error: authError } = await supabase.auth.signUp({
            email,
            password,
        });

        setLoading(false);

        if (authError) {
            setError(authError.message);
            return;
        }

        // Navigate to onboarding after successful signup
        router.replace('/(auth)/onboarding');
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
                Create Account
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
                    placeholder="Password (min 8 characters)"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    data-testid="password-input"
                />

                <Input
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    data-testid="confirm-password-input"
                />

                {error ? (
                    <Text color="$error" textAlign="center" data-testid="error-toast">
                        {error}
                    </Text>
                ) : null}

                <Button
                    onPress={handleSignup}
                    disabled={loading}
                    backgroundColor="$primary"
                    color="white"
                    data-testid="signup-button"
                >
                    {loading ? 'Creating account...' : 'Sign Up'}
                </Button>
            </YStack>

            <XStack justifyContent="center" gap="$2" marginTop="$4">
                <Text color="$textMuted">Already have an account?</Text>
                <Link href="/(auth)/login" asChild>
                    <Text color="$primary" pressStyle={{ opacity: 0.7 }}>
                        Sign In
                    </Text>
                </Link>
            </XStack>
        </YStack>
    );
}
