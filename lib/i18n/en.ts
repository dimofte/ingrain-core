/**
 * English translation resources
 * Single namespace for UI chrome strings
 */
export const en = {
  translation: {
    // Auth - Social Auth
    'auth.continueWithGoogle': 'Continue with Google',
    'auth.continueWithApple': 'Continue with Apple',
    'auth.continueWith': 'Continue with {{provider}}',
    'auth.error.providerMismatch':
      'No account found with this provider. Please use the provider you originally signed up with.',
    'auth.error.oauthCancelled': 'Sign in was cancelled',
    'auth.error.oauthFailed': 'Sign in failed. Please try again.',
    'auth.error.sessionExpired': 'Your session has expired. Please sign in again.',

    // Auth - Login Screen
    'auth.login.title': 'Welcome Back',
    'auth.login.email.placeholder': 'Email',
    'auth.login.password.placeholder': 'Password',
    'auth.login.button': 'Log In',
    'auth.login.error.invalid': 'Invalid email or password',
    'auth.login.error.fields': 'Please enter your email and password',
    'auth.login.error.generic': 'Login failed. Please try again.',
    'auth.login.signup.prompt': "Don't have an account?",
    'auth.login.signup.link': 'Sign Up',

    // Auth - Signup Screen
    'auth.signup.title': 'Create Account',
    'auth.signup.email.placeholder': 'Email',
    'auth.signup.password.placeholder': 'Password (min 8 characters)',
    'auth.signup.confirmPassword.placeholder': 'Confirm Password',
    'auth.signup.button': 'Sign Up',
    'auth.signup.button.loading': 'Creating account...',
    'auth.signup.error.exists': 'An account with this email already exists',
    'auth.signup.error.weak': 'Password must be at least 8 characters',
    'auth.signup.error.mismatch': 'Passwords do not match',
    'auth.signup.error.fields': 'Please fill in all fields',
    'auth.signup.error.generic': 'Signup failed. Please try again.',
    'auth.signup.login.prompt': 'Already have an account?',
    'auth.signup.login.link': 'Sign In',

    // Auth - Onboarding Screen
    'auth.onboarding.title': 'Welcome to eql',
    'auth.onboarding.subtitle': 'Your journey to lasting behavior change starts here.',
    'auth.onboarding.dailyPractice.title': '🌱 Daily Practice',
    'auth.onboarding.dailyPractice.description':
      'Small, consistent steps lead to big changes. Just 5 minutes a day.',
    'auth.onboarding.longTerm.title': '📅 Long-term Journey',
    'auth.onboarding.longTerm.description':
      "This isn't a quick fix. Expect weeks and months of practice for real transformation.",
    'auth.onboarding.realWorld.title': '🌍 Real-World Application',
    'auth.onboarding.realWorld.description':
      'Apply what you learn in your daily life through homework assignments.',
    'auth.onboarding.button': 'Start First Lesson',

    // UI Components
    'ui.loading': 'Loading...',
    'ui.error': 'Something went wrong',
    'ui.empty.default': 'No items found',
  },
} as const;
