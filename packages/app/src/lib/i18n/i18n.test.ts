/**
 * i18n basic functionality tests
 * Validates that i18n is initialized correctly and translations resolve
 */
import { i18n } from './index';

describe('i18n initialization', () => {
  it('should be initialized with English as default language', () => {
    expect(i18n.language).toBe('en');
  });

  it('should resolve translation keys to English strings', () => {
    expect(i18n.t('settings.localProfile.title')).toBe('Local profile');
  });

  it('should interpolate values', () => {
    expect(i18n.t('dashboard.quests.newBadge', { count: 2 })).toBe('2 new');
  });

  it('should resolve UI component translations', () => {
    expect(i18n.t('ui.loading')).toBe('Loading...');
    expect(i18n.t('ui.empty.default')).toBe('No items found');
  });

  it('should return key for missing translations', () => {
    expect(i18n.t('nonexistent.key')).toBe('nonexistent.key');
  });
});
