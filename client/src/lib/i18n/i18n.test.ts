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
    expect(i18n.t('auth.login.title')).toBe('Welcome Back');
    expect(i18n.t('auth.login.email.placeholder')).toBe('Email');
    expect(i18n.t('auth.login.button')).toBe('Log In');
  });

  it('should resolve register screen translations', () => {
    expect(i18n.t('auth.register.title')).toBe('Create your account');
    expect(i18n.t('auth.register.signIn')).toBe('Sign in');
  });

  it('should interpolate values into OTP strings', () => {
    expect(i18n.t('auth.otp.verify.subtitle', { email: 'a@b.com' })).toBe(
      'We sent a 6-digit code to a@b.com.'
    );
    expect(i18n.t('auth.otp.resendIn', { seconds: 42 })).toBe('Resend in 42s');
  });

  it('should resolve UI component translations', () => {
    expect(i18n.t('ui.loading')).toBe('Loading...');
    expect(i18n.t('ui.empty.default')).toBe('No items found');
  });

  it('should return key for missing translations', () => {
    expect(i18n.t('nonexistent.key')).toBe('nonexistent.key');
  });
});
