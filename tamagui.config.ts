import { createTamagui } from 'tamagui';
import { createInterFont } from '@tamagui/font-inter';
import { shorthands } from '@tamagui/shorthands';
import { themes, tokens } from '@tamagui/config/v3';

const interFont = createInterFont();

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS — SUNSET CORAL THEME (from eql-final-design.html)
// ═══════════════════════════════════════════════════════════════
const sunsetCoralTokens = {
    ...tokens,
    color: {
        ...tokens.color,
        // Primary Palette (Sunset Coral)
        primary: '#e85d4c',
        primarySoft: '#f4978e',
        primaryPale: '#fbc4ab',

        // Accent Colors
        accentGold: '#d4a373',
        success: '#7c9473',
        successLight: '#a3b899',
        warning: '#d4a373',
        error: '#c44536',

        // Backgrounds (warm cream palette)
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
        background: sunsetCoralTokens.color.background,
        backgroundHover: sunsetCoralTokens.color.backgroundCard,
        backgroundPress: sunsetCoralTokens.color.backgroundCard,
        backgroundFocus: sunsetCoralTokens.color.backgroundCard,

        // Text
        color: sunsetCoralTokens.color.textPrimary,
        colorHover: sunsetCoralTokens.color.textPrimary,
        colorPress: sunsetCoralTokens.color.textSecondary,
        colorFocus: sunsetCoralTokens.color.textPrimary,

        // Borders
        borderColor: sunsetCoralTokens.color.border,
        borderColorHover: sunsetCoralTokens.color.textTertiary,
        borderColorFocus: sunsetCoralTokens.color.primary,
        borderColorPress: sunsetCoralTokens.color.border,

        // Accents
        placeholderColor: sunsetCoralTokens.color.textTertiary,
    },
    dark: {
        ...themes.dark,
        // Dark theme from eql-final-design-dark.html
        // Backgrounds
        background: '#1a1614',
        backgroundHover: '#262220',
        backgroundPress: '#302b28',
        backgroundFocus: '#262220',

        // Text
        color: '#f5ebe6',
        colorHover: '#f5ebe6',
        colorPress: '#a89a8f',
        colorFocus: '#f5ebe6',

        // Borders
        borderColor: '#3d3532',
        borderColorHover: '#6d6058',
        borderColorFocus: '#e86a5a',
        borderColorPress: '#3d3532',

        // Accents
        placeholderColor: '#6d6058',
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
    tokens: sunsetCoralTokens,
    themes: customThemes,
});

export default config;

export type AppConfig = typeof config;

declare module 'tamagui' {
    interface TamaguiCustomConfig extends AppConfig { }
}
