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
    'auth.callback.errorTitle': 'Authentication Error',
    'auth.callback.returnToLogin': 'Return to Login',

    // Auth - Login Screen
    'auth.login.title': 'Welcome Back',
    'auth.login.email.placeholder': 'Email',
    'auth.login.button': 'Log In',
    'auth.login.signup.prompt': "Don't have an account?",
    'auth.login.signup.link': 'Sign Up',

    // Auth - Signup Screen
    'auth.signup.title': 'Create Account',
    'auth.signup.button': 'Sign Up',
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
