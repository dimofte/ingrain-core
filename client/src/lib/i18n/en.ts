/**
 * English translation resources
 * Single namespace for UI chrome strings
 */
export const en = {
  translation: {
    // Settings
    'settings.localProfile.title': 'Local profile',
    'settings.localProfile.description':
      'No account needed. Your progress stays in the database on this computer.',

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
