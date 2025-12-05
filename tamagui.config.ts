import { createTamagui } from 'tamagui';
import { createInterFont } from '@tamagui/font-inter';
import { shorthands } from '@tamagui/shorthands';
import { themes, tokens } from '@tamagui/config/v3';

const interFont = createInterFont();

const sunsetCoralTokens = {
    ...tokens,
    color: {
        ...tokens.color,
        // Sunset Coral palette
        primary: '#FF6B6B',
        primaryDark: '#E85555',
        primaryLight: '#FF8A8A',
        secondary: '#4ECDC4',
        secondaryDark: '#3DBDB5',
        background: '#1A1A2E',
        backgroundLight: '#16213E',
        surface: '#0F3460',
        text: '#EAEAEA',
        textMuted: '#A0A0A0',
        success: '#4CAF50',
        warning: '#FFC107',
        error: '#F44336',
    },
};

// Dark theme as default per architecture docs
const customThemes = {
    ...themes,
    dark: {
        ...themes.dark,
        background: sunsetCoralTokens.color.background,
        backgroundHover: sunsetCoralTokens.color.backgroundLight,
        backgroundPress: sunsetCoralTokens.color.surface,
        color: sunsetCoralTokens.color.text,
        colorHover: sunsetCoralTokens.color.text,
        colorPress: sunsetCoralTokens.color.textMuted,
        borderColor: sunsetCoralTokens.color.surface,
        primary: sunsetCoralTokens.color.primary,
    },
};

export const config = createTamagui({
    defaultTheme: 'dark',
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
