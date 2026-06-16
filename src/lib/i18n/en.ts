/**
 * English translation resources
 * Single namespace for UI chrome strings
 */
export const en = {
  translation: {
    // Auth - Unified Auth Screen
    'auth.unified.title': 'Welcome to eql',
    'auth.unified.subtitle': 'Sign in to continue your learning journey',

    // Auth - Email Login Screen
    'auth.login.title': 'Welcome Back',
    'auth.login.subtitle': 'Use your email and password to continue.',
    'auth.login.email.label': 'Email',
    'auth.login.email.placeholder': 'Email',
    'auth.login.password.label': 'Password',
    'auth.login.password.placeholder': 'Password',
    'auth.login.button': 'Log In',
    'auth.login.loading': 'Signing in...',
    'auth.login.error.missingFields': 'Enter your email and password.',
    'auth.login.error.invalidCredentials': 'Invalid email or password.',

    // Auth - Signup (reserved)
    'auth.signup.title': 'Create Account',
    'auth.signup.button': 'Sign Up',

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
    'auth.callback.returnToLogin': 'Return to Sign In',

    // UI Components
    'ui.loading': 'Loading...',
    'ui.error': 'Something went wrong',
    'ui.empty.default': 'No items found',

    // Dashboard - Welcome Section (First-time users)
    'dashboard.welcome.title': 'Your journey begins',
    'dashboard.welcome.subtitle': 'Start learning. Start practicing. Start connecting.',

    // Dashboard - Practice Card
    'dashboard.practice.titleFirstTime': 'Daily Practice',
    'dashboard.practice.emptyState':
      'Complete lessons to unlock practice exercises you can apply in your daily conversations.',
    'dashboard.practice.comingSoon': 'Coming Soon',
    'dashboard.practice.teaserText': 'Pause before responding in conversations',
    'dashboard.practice.practiceCount_one': 'PRACTICED {{count}}× THIS WEEK',
    'dashboard.practice.practiceCount_other': 'PRACTICED {{count}}× THIS WEEK',
    'dashboard.practice.doneButton': '✓ Done',
    'dashboard.practice.replaceButton': '↻ Replace',
    'dashboard.practice.addButton': '+ Add Practice',
    'dashboard.practice.doneAccessibility': 'Mark practice as done',
    'dashboard.practice.replaceAccessibility': 'Replace practice',
    'dashboard.practice.addAccessibility': 'Add practice item',

    // Lesson - Screen Feedback ("Report a problem")
    'lesson.feedback.flagA11yLabel': 'Report a problem with this screen',
    'lesson.feedback.title': 'Report a problem',
    'lesson.feedback.subtitle': 'Help us improve this screen. Pick what applies.',
    'lesson.feedback.category.confusing': 'Confusing',
    'lesson.feedback.category.typo': 'Typo / error',
    'lesson.feedback.category.wrongAnswer': 'Wrong answer',
    'lesson.feedback.category.tooHard': 'Too hard',
    'lesson.feedback.category.other': 'Other',
    'lesson.feedback.commentPlaceholder': 'Add details (optional)…',
    'lesson.feedback.submit': 'Send feedback',
    'lesson.feedback.thanks': 'Thanks for your feedback!',
    'lesson.feedback.closeA11yLabel': 'Close feedback',

    // Topic Card (dashboard lesson list)
    // Status tags are phrase case; the card uppercases them visually via CSS.
    'topicCard.status.upNext': 'Up next',
    'topicCard.status.inProgress': 'In progress',
    'topicCard.status.completed': 'Completed',
    'topicCard.status.locked': 'Locked',
    'topicCard.kind.discover': 'Discover',
    'topicCard.kind.lockIn': 'Lock In',
    'topicCard.kind.refresh': 'Refresh',
    'topicCard.kind.reconnect': 'Reconnect',
    'topicCard.continue': 'Continue',
    'topicCard.continueA11y': 'Continue lesson',
    'topicCard.expandA11y': 'Expand topic {{name}}',
    'topicCard.collapseA11y': 'Collapse topic {{name}}',
  },
} as const;
