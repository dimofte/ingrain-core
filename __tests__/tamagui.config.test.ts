import config from '../tamagui.config';

describe('tamagui.config', () => {
    it('has correct primary color token', () => {
        // Accessing tokens can differ based on how Tamagui processes them
        // Usually config.tokens.color.primary is an object with .val
        // But in tests it might match the input structure or processed structure.
        // Let's check safely.
        const primary = config.tokens.color.primary;
        expect(primary.val).toBe('#FF6B6B');
    });

    it('has dark theme configured', () => {
        const darkTheme = config.themes.dark;
        expect(darkTheme).toBeDefined();
        expect(darkTheme.background.val).toBe('#1A1A2E');
    });
});
