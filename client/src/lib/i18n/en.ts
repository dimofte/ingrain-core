/**
 * English translation resources
 * Single namespace for UI chrome strings
 */
export const en = {
  translation: {
    // Auth - Unified Entry Screen (email OTP primary, Google alongside)
    'auth.unified.title': 'Welcome to Ingrain',
    'auth.unified.subtitle': 'Sign in to continue your learning journey',
    'auth.unified.dividerOr': 'or',
    'auth.unified.noAccountPrompt': 'New here?',
    'auth.unified.createAccount': 'Create an account',

    // Auth - Email OTP
    'auth.otp.email.label': 'Email',
    'auth.otp.email.placeholder': 'you@example.com',
    'auth.otp.send': 'Send code',
    'auth.otp.sending': 'Sending code...',
    'auth.otp.verify.title': 'Check your email',
    'auth.otp.verify.subtitle': 'We sent a 6-digit code to {{email}}.',
    'auth.otp.code.label': 'Code',
    'auth.otp.code.placeholder': '123456',
    'auth.otp.submit': 'Continue',
    'auth.otp.verifying': 'Verifying...',
    'auth.otp.resend': 'Resend code',
    'auth.otp.resendIn': 'Resend in {{seconds}}s',
    'auth.otp.changeEmail': 'Use a different email',
    'auth.otp.error.missingEmail': 'Enter your email address.',
    'auth.otp.error.invalidEmail': 'Enter a valid email address.',
    'auth.otp.error.missingCode': 'Enter the 6-digit code.',
    'auth.otp.error.invalidCode': 'That code is wrong or has expired. Request a new one.',
    'auth.otp.error.noAccount': 'No account with that email.',
    'auth.otp.error.rateLimited': 'Too many attempts. Wait a moment and try again.',
    'auth.otp.error.hardStopped': 'Too many attempts for this email. Try again in an hour.',
    'auth.otp.error.captcha': 'Verification failed. Reload the page and try again.',
    // The code is Cloudflare's (e.g. 600010) and is the difference between a diagnosable
    // report and "the captcha is broken".
    'auth.otp.error.captchaCode':
      'Verification failed (error {{code}}). Reload the page and try again.',
    'auth.otp.error.generic': 'Something went wrong. Please try again.',

    // Auth - Register
    'auth.register.title': 'Create your account',
    'auth.register.subtitle': "We'll email you a code to confirm.",
    'auth.register.name.label': 'Name',
    'auth.register.name.placeholder': 'What should we call you?',
    'auth.register.error.missingName': 'Enter your name.',
    'auth.register.haveAccount': 'Already have an account?',
    'auth.register.signIn': 'Sign in',

    // Auth - Email Login Screen (hidden; agent + E2E testing only)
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

    // Auth - Social Auth
    'auth.continueWithGoogle': 'Continue with Google',
    'auth.continueWithApple': 'Continue with Apple',
    'auth.continueWith': 'Continue with {{provider}}',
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

    // Dashboard - Hero Card
    'dashboard.hero.label.firstLesson': 'First Lesson',
    'dashboard.hero.label.continueLearning': 'Continue Learning',
    'dashboard.hero.title.default': 'Continue Learning',
    'dashboard.hero.description.startJourney': 'Tap to start your learning journey.',
    'dashboard.hero.description.continueJourney': 'Tap to continue your learning journey.',
    'dashboard.hero.accessibilityLabel': 'Continue Learning',
    'dashboard.hero.label.latestTopic': 'Latest topic',
    'dashboard.hero.description.letItSettle': 'Let it settle.',
    'dashboard.hero.accessibilityLabelLatestTopic': 'Latest topic: {{name}}',

    // Dashboard - Quests (Daily Practice)
    'dashboard.quests.title': 'Daily Practice',
    'dashboard.quests.emptyTitle': 'Nothing in motion yet',
    'dashboard.quests.emptySub':
      'What you learn in lessons becomes skills to practice in real situations.',
    'dashboard.quests.openButton': 'Open your practice collection',
    'dashboard.quests.openAccessibility': 'Open your practice collection',
    'dashboard.quests.startFirstLesson': 'Head to your lessons',
    'dashboard.quests.newBadge_one': '{{count}} new',
    'dashboard.quests.newBadge_other': '{{count}} new',

    // Quests - card + detail
    'quests.oneTime.todo': 'Your move',
    'quests.oneTime.done': 'Nailed it',
    'quests.detail.markedDone': 'Marked done',
    'quests.completedCount_one': 'Completed {{count}} time',
    'quests.completedCount_other': 'Completed {{count}} times',
    'quests.new': 'NEW',

    // Quests - catalog
    'quests.catalog.title': 'Daily Practice',
    'quests.filter.available': 'Available',
    'quests.filter.active': 'Active',
    'quests.filter.archived': 'Archived',
    'quests.empty.available': 'Complete lessons to unlock skills to practice.',
    'quests.empty.active': 'No active practice yet. Add one from Available.',
    'quests.empty.archived': 'Nothing archived yet.',

    // Quests - actions
    'quests.action.practice': 'Practice',
    'quests.action.pause': 'Pause',
    'quests.action.archive': 'Archive',
    'quests.action.unarchive': 'Unarchive',
    'quests.action.repeat': 'Repeat',
    'quests.action.undo': 'Undo',
    'quests.action.undoLast': 'Undo last',

    // Quests - post-lesson completion sheet
    'quests.lessonComplete.titleUnlocked': 'Ready to try this for real?',
    'quests.lessonComplete.titleNone': 'Lesson complete',
    'quests.lessonComplete.subtitleUnlocked_one':
      'You just unlocked {{count}} real-world practice. Small reps, real change.',
    'quests.lessonComplete.subtitleUnlocked_other':
      'You just unlocked {{count}} real-world practices. Small reps, real change.',
    'quests.lessonComplete.subtitleNone': 'Nice work — keep the momentum going.',
    'quests.lessonComplete.continue': 'Continue learning',
    'quests.lessonComplete.seePractice': 'See practice',
    'quests.lessonComplete.dashboard': 'Back to dashboard',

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
    'topicCard.kind.anchor': 'Anchor',
    'topicCard.kind.refresh': 'Refresh',
    'topicCard.kind.reconnect': 'Reconnect',
    'topicCard.pacing.tomorrow': 'Tomorrow',
    'topicCard.pacing.hardNote':
      'Give today’s learning time to stick. The next topic unlocks tomorrow.',
    'topicCard.pacing.softNote':
      'Keep going if it feels right. Still, you may get more from practicing what you’ve learned.',
    'topicCard.pacing.continueNow': 'Continue now',
    'topicCard.pacing.continueTomorrow': 'Continue tomorrow',
    'topicCard.pacing.softStepA11y': 'Lesson {{name}} — tap for a note about pacing',
    'topicCard.openStepA11y': 'Open lesson {{name}}',
    'topicCard.expandA11y': 'Expand topic {{name}}',
    'topicCard.collapseA11y': 'Collapse topic {{name}}',
  },
} as const;
