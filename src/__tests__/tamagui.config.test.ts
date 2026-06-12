import tamaguiConfig from '../../tamagui.config';

describe('tamagui.config', () => {
  it('has correct primary color token (warm blend teal)', () => {
    // Primary color from the warm-blend design tokens (introduced in #80)
    const primary = tamaguiConfig.tokens.color.primary;
    expect(primary.val).toBe('#4e8a96');
  });

  it('has light theme configured with warm cream background', () => {
    const lightTheme = tamaguiConfig.themes.light;
    expect(lightTheme).toBeDefined();
    // Background from design.html: #fffcf9
    expect(lightTheme.background.val).toBe('#fffcf9');
  });

  it('has dark theme configured with warm dark background', () => {
    const darkTheme = tamaguiConfig.themes.dark;
    expect(darkTheme).toBeDefined();
    // Dark background from the warm-blend design tokens (introduced in #80)
    expect(darkTheme.background.val).toBe('#12100e');
  });
});
