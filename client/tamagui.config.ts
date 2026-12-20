import { createTamagui, createFont, isWeb } from 'tamagui';
import { shorthands } from '@tamagui/shorthands';
import { animations as baseAnimations, themes, tokens } from '@tamagui/config/v3';

// Inter font for body text
// On web: uses 'Inter' from the Google Fonts <link> injected in src/app/_layout.tsx
// On native: uses the bundled expo-google-fonts (loaded by useFonts in _layout.tsx)
// with face mapping for different weights
const interFont = createFont({
  family: isWeb ? 'Inter' : 'Inter_400Regular',
  size: {
    1: 11,
    2: 12,
    3: 13,
    4: 14,
    5: 15,
    6: 16,
    7: 18,
    8: 20,
    9: 24,
    10: 32,
  },
  lineHeight: {
    1: 15,
    2: 16,
    3: 18,
    4: 19,
    5: 20,
    6: 22,
    7: 24,
    8: 26,
    9: 30,
    10: 40,
  },
  weight: {
    4: '400',
    5: '500',
    6: '600',
    7: '700',
  },
  letterSpacing: {
    4: 0,
    5: 0,
    6: -0.1,
    7: -0.2,
  },
  face: {
    400: { normal: 'Inter_400Regular' },
    500: { normal: 'Inter_500Medium' },
    600: { normal: 'Inter_600SemiBold' },
    700: { normal: 'Inter_700Bold' },
  },
});

// Newsreader font for headings
// On web: uses 'Newsreader' from the Google Fonts <link> injected in src/app/_layout.tsx
// On native: uses the bundled expo-google-fonts (loaded by useFonts in _layout.tsx)
// with face mapping for different weights
const headingFont = createFont({
  family: isWeb ? 'Newsreader' : 'Newsreader_600SemiBold',
  size: {
    1: 12,
    2: 14,
    3: 15,
    4: 16,
    5: 18,
    6: 20,
    7: 24,
    8: 28,
    9: 32,
    10: 40,
  },
  lineHeight: {
    1: 16,
    2: 18,
    3: 20,
    4: 22,
    5: 24,
    6: 26,
    7: 30,
    8: 34,
    9: 40,
    10: 48,
  },
  weight: {
    4: '400',
    5: '500',
    6: '600',
  },
  letterSpacing: {
    4: 0,
    5: -0.2,
    6: -0.3,
  },
  face: {
    400: { normal: 'Newsreader_400Regular' },
    500: { normal: 'Newsreader_500Medium' },
    600: { normal: 'Newsreader_600SemiBold' },
  },
});

const smoothBezier = 'cubic-bezier(0.215, 0.610, 0.355, 1.000)';
// NOTE: `baseAnimations` is an already-built driver object (CSS on web, react-native on
// native); spreading extra keys over it is ignored by the driver, so these overrides do not
// change the built-in timings — they are kept only for parity with the prior config. To match
// the lesson-list expand/collapse feel (docs/design/design.html), the lesson cards use the
// built-in `quicker` key (cubic-bezier(0.215,0.610,0.355,1) 300ms), which is close to the
// design's 320ms material curve and applies on both platforms.
const animations = {
  ...baseAnimations,
  quick: `${smoothBezier} 250ms`,
  quicker: `${smoothBezier} 200ms`,
  quickest: `${smoothBezier} 150ms`,
  slower: `${smoothBezier} 300ms`,
};

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS — WARM BLEND THEME (V5 - Aegean Blue Primary)
// ═══════════════════════════════════════════════════════════════
const warmBlendTokens = {
  ...tokens,
  color: {
    ...tokens.color,
    // Primary Palette (Aegean Blue)
    primary: '#4e8a96',
    primarySoft: '#6ba3ad',
    primaryPale: '#a8ccd3',
    primaryBg: '#edf5f7',
    primaryDark: '#3d7582',

    // Accent Colors (Terracotta for incorrect/error states)
    accent: '#d46349',
    accentSoft: '#ee8a73',
    accentPale: '#f5b8a8',
    accentBg: '#fef5f3',
    accentDark: '#b85540',

    // Success (Sage Green)
    success: '#7c9473',
    successLight: '#a3b899',
    successDark: '#6a8262',
    successBg: '#f0f5ee',

    // Other
    accentGold: '#d4a373',
    warning: '#d4a373',
    error: '#d46349',

    // Backgrounds (light mode)
    background: '#fffcf9',
    backgroundCard: '#fef7f0',
    backgroundElevated: '#ffffff',

    // Text Colors (warm brown palette)
    textPrimary: '#33261d',
    textSecondary: '#7a6a5f',
    textTertiary: '#a89a8f',
    textInverse: '#fffaf5',

    // Borders
    border: '#f0e4d8',
    borderLight: '#f7efe7',
    borderStrong: '#e0d4c8',
  },
};

// Light theme as primary (matches design)
const customThemes = {
  ...themes,
  light: {
    ...themes.light,
    // Backgrounds
    background: warmBlendTokens.color.background,
    backgroundHover: warmBlendTokens.color.backgroundCard,
    backgroundPress: warmBlendTokens.color.backgroundCard,
    backgroundFocus: warmBlendTokens.color.backgroundCard,
    backgroundCard: warmBlendTokens.color.backgroundCard,
    surface: warmBlendTokens.color.backgroundElevated,

    // Text
    color: warmBlendTokens.color.textPrimary,
    colorHover: warmBlendTokens.color.textPrimary,
    colorPress: warmBlendTokens.color.textSecondary,
    colorFocus: warmBlendTokens.color.textPrimary,
    textMuted: warmBlendTokens.color.textSecondary,
    textTertiary: warmBlendTokens.color.textTertiary,
    textInverse: warmBlendTokens.color.textInverse,

    // Borders
    borderColor: warmBlendTokens.color.border,
    borderColorHover: warmBlendTokens.color.textTertiary,
    borderColorFocus: warmBlendTokens.color.primary,
    borderColorPress: warmBlendTokens.color.border,
    border: warmBlendTokens.color.border,
    borderLight: warmBlendTokens.color.borderLight,
    borderStrong: warmBlendTokens.color.borderStrong,

    // Primary palette (Aegean Blue)
    primary: warmBlendTokens.color.primary,
    primarySoft: warmBlendTokens.color.primarySoft,
    primaryPale: warmBlendTokens.color.primaryPale,
    primaryBg: warmBlendTokens.color.primaryBg,
    primaryDark: warmBlendTokens.color.primaryDark,

    // Accent colors (Terracotta)
    accent: warmBlendTokens.color.accent,
    accentSoft: warmBlendTokens.color.accentSoft,
    accentPale: warmBlendTokens.color.accentPale,
    accentBg: warmBlendTokens.color.accentBg,
    accentDark: warmBlendTokens.color.accentDark,

    // Success (Sage Green)
    success: warmBlendTokens.color.success,
    successLight: warmBlendTokens.color.successLight,
    successDark: warmBlendTokens.color.successDark,
    successBg: warmBlendTokens.color.successBg,

    // Other
    error: warmBlendTokens.color.error,

    // Shadows (opacity baked in; used for subtle icon-button / disc elevation)
    shadowSubtle: 'rgba(51, 38, 29, 0.12)',

    // Accents
    placeholderColor: warmBlendTokens.color.textTertiary,
  },
  dark: {
    ...themes.dark,
    // Dark theme (Warm Blend V5)
    // Backgrounds
    background: '#12100e',
    backgroundHover: '#1c1816',
    backgroundPress: '#262220',
    backgroundFocus: '#1c1816',
    backgroundCard: '#1c1816',
    surface: '#262220',

    // Text
    color: '#f5f0ed',
    colorHover: '#f5f0ed',
    colorPress: '#a89a8f',
    colorFocus: '#f5f0ed',
    textMuted: '#a89a8f',
    textTertiary: '#6d625b',
    textInverse: '#12100e',

    // Borders
    borderColor: '#2e2824',
    borderColorHover: '#6d625b',
    borderColorFocus: warmBlendTokens.color.primary,
    borderColorPress: '#2e2824',
    border: '#2e2824',
    borderLight: '#1c1816',
    borderStrong: '#3a3330',

    // Primary palette (Aegean Blue)
    primary: warmBlendTokens.color.primary,
    primarySoft: warmBlendTokens.color.primarySoft,
    primaryPale: warmBlendTokens.color.primaryPale,
    primaryBg: warmBlendTokens.color.primaryBg,
    primaryDark: warmBlendTokens.color.primaryDark,

    // Accent colors (Terracotta)
    accent: warmBlendTokens.color.accent,
    accentSoft: warmBlendTokens.color.accentSoft,
    accentPale: warmBlendTokens.color.accentPale,
    accentBg: warmBlendTokens.color.accentBg,
    accentDark: warmBlendTokens.color.accentDark,

    // Success (Sage Green)
    success: warmBlendTokens.color.success,
    successLight: warmBlendTokens.color.successLight,
    successDark: warmBlendTokens.color.successDark,
    successBg: warmBlendTokens.color.successBg,

    // Other
    error: warmBlendTokens.color.error,

    // Shadows (stronger on dark surfaces so the elevation still reads)
    shadowSubtle: 'rgba(0, 0, 0, 0.44)',

    // Accents
    placeholderColor: '#6d625b',
  },
};

export const config = createTamagui({
  defaultTheme: 'light',
  shouldAddPrefersColorThemes: true,
  themeClassNameOnRoot: true,
  shorthands,
  // Core `Text` defaults to `fontFamily: 'unset'`, which Tamagui resolves to this font.
  // Without it, a plain `Text` gets no font-family and web falls back to the browser serif.
  defaultFont: 'body',
  fonts: {
    heading: headingFont,
    body: interFont,
  },
  animations,
  tokens: warmBlendTokens,
  themes: customThemes,
});

export default config;

export type AppConfig = typeof config;

declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface TamaguiCustomConfig extends AppConfig {}
}
