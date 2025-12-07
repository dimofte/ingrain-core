import config from '../tamagui.config';

describe('tamagui.config', () => {
    it('has correct primary color token (Sunset Coral)', () => {
        // Primary color from eql-final-design.html: #e85d4c
        const primary = config.tokens.color.primary;
        expect(primary.val).toBe('#e85d4c');
    });

    it('has light theme configured with warm cream background', () => {
        const lightTheme = config.themes.light;
        expect(lightTheme).toBeDefined();
        // Background from eql-final-design.html: #fffcf9
        expect(lightTheme.background.val).toBe('#fffcf9');
    });

    it('has dark theme configured with warm dark background', () => {
        const darkTheme = config.themes.dark;
        expect(darkTheme).toBeDefined();
        // Background from eql-final-design-dark.html: #1a1614
        expect(darkTheme.background.val).toBe('#1a1614');
    });
});
