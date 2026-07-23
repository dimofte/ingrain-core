import { useSettingsStore } from '../useSettingsStore';

// The store imports AsyncStorage for its native persist adapter; under Jest the
// native module is absent, so use the library's own mock. (babel-jest hoists
// this above the import above.)
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const reset = () =>
  useSettingsStore.setState({
    byUser: {},
    currentUserId: null,
    theme: 'light',
    notificationsEnabled: false,
    notificationTime: '09:00',
    hasCompletedOnboarding: false,
    hasEngagedWithHero: false,
  });

const s = () => useSettingsStore.getState();

describe('useSettingsStore (per-user settings)', () => {
  beforeEach(reset);

  it('keeps each account settings separate on a shared device', () => {
    s().setActiveUser('user-a');
    s().setTheme('dark');
    s().setHeroEngaged();

    s().setActiveUser('user-b');
    expect(s().theme).toBe('light');
    expect(s().hasEngagedWithHero).toBe(false);

    s().setActiveUser('user-a');
    expect(s().theme).toBe('dark');
    expect(s().hasEngagedWithHero).toBe(true);
  });

  it('projects defaults for an account that has never set anything', () => {
    s().setActiveUser('fresh-user');
    expect(s().theme).toBe('light');
    expect(s().notificationTime).toBe('09:00');
    expect(s().hasCompletedOnboarding).toBe(false);
  });

  it('stores logged-out changes in the anonymous bucket, not under a user', () => {
    s().setTheme('dark');
    expect(s().theme).toBe('dark');

    s().setActiveUser('user-a');
    expect(s().theme).toBe('light');
  });

  it('reset() forgets only the target account', () => {
    s().setActiveUser('user-a');
    s().setTheme('dark');
    s().setActiveUser('user-b');
    s().setHeroEngaged();

    s().reset('user-b');
    expect(s().currentUserId).toBeNull();
    expect(s().hasEngagedWithHero).toBe(false);

    s().setActiveUser('user-b');
    expect(s().hasEngagedWithHero).toBe(false);
    s().setActiveUser('user-a');
    expect(s().theme).toBe('dark');
  });

  it('reset() defaults to the active account', () => {
    s().setActiveUser('user-a');
    s().setTheme('dark');

    s().reset();

    s().setActiveUser('user-a');
    expect(s().theme).toBe('light');
  });

  it('setHeroEngaged() is idempotent', () => {
    s().setActiveUser('user-a');
    s().setHeroEngaged();
    s().setHeroEngaged();
    expect(s().hasEngagedWithHero).toBe(true);
  });
});
