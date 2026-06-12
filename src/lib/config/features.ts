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
   * Requires Apple Developer setup and Supabase Apple provider configuration.
   */
  appleAuth: process.env.EXPO_PUBLIC_APPLE_AUTH_ENABLED === 'true',
} as const;
