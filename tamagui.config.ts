import { createTamagui } from 'tamagui';
import { createInterFont } from '@tamagui/font-inter';
import { shorthands } from '@tamagui/shorthands';
import { themes, tokens } from '@tamagui/config/v3';

const interFont = createInterFont();

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS — WARM BLEND THEME (V4)
// ═══════════════════════════════════════════════════════════════
const warmBlendTokens = {
  ...tokens,
  color: {
    ...tokens.color,
    // Primary Palette (Warm Blend V4)
    primary: '#d46349',
    primarySoft: '#ee8a73',
    primaryPale: '#f5b8a8',
    primaryDark: '#b85540',

    // Accent Colors
    accentGold: '#d4a373',
    success: '#7c9473',
    successLight: '#a3b899',
    warning: '#d4a373',
    error: '#c44536',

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

    // Text
    color: warmBlendTokens.color.textPrimary,
    colorHover: warmBlendTokens.color.textPrimary,
    colorPress: warmBlendTokens.color.textSecondary,
    colorFocus: warmBlendTokens.color.textPrimary,

    // Borders
    borderColor: warmBlendTokens.color.border,
    borderColorHover: warmBlendTokens.color.textTertiary,
    borderColorFocus: warmBlendTokens.color.primary,
    borderColorPress: warmBlendTokens.color.border,

    // Accents
    placeholderColor: warmBlendTokens.color.textTertiary,
  },
  dark: {
    ...themes.dark,
    // Dark theme (Warm Blend V4)
    // Backgrounds
    background: '#12100e',
    backgroundHover: '#1c1816',
    backgroundPress: '#262220',
    backgroundFocus: '#1c1816',

    // Text
    color: '#f5f0ed',
    colorHover: '#f5f0ed',
    colorPress: '#a89a8f',
    colorFocus: '#f5f0ed',

    // Borders
    borderColor: '#2e2824',
    borderColorHover: '#6d625b',
    borderColorFocus: '#d46349',
    borderColorPress: '#2e2824',

    // Accents
    placeholderColor: '#6d625b',
  },
};

export const config = createTamagui({
  defaultTheme: 'light',
  shouldAddPrefersColorThemes: true,
  themeClassNameOnRoot: true,
  shorthands,
  fonts: {
    heading: interFont,
    body: interFont,
  },
  tokens: warmBlendTokens,
  themes: customThemes,
});

export default config;

export type AppConfig = typeof config;

declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface TamaguiCustomConfig extends AppConfig {}
}
