/**
 * Feature flags configuration
 *
 * Controls feature visibility based on environment variables.
 * All feature flags should be defined here for centralized management.
 */

export const features = {
  /**
   * Enable Apple OAuth authentication button.
   * Set EXPO_PUBLIC_APPLE_AUTH_ENABLED=true to show Apple login option.
   * Requires Apple Developer setup and Better Auth Apple provider configuration.
   */
  appleAuth: process.env.EXPO_PUBLIC_APPLE_AUTH_ENABLED === 'true',

  /**
   * Cloudflare Turnstile sitekey.
   *
   * Empty => TurnstileWidget renders nothing and emits 'dev-bypass'. That is safe ONLY
   * because local and CI point GoTrue at Turnstile's always-passing test secret, which
   * validates any token. Production MUST set a real key, or captcha protection is
   * effectively off.
   */
  turnstileSiteKey: process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '',
} as const;
