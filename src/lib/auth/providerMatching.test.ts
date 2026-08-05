import { normalizeProvider } from './providerMatching';

describe('normalizeProvider', () => {
  it('lowercases and trims', () => {
    expect(normalizeProvider('  Google ')).toBe('google');
  });
  it('returns null for empty/nullish', () => {
    expect(normalizeProvider('')).toBeNull();
    expect(normalizeProvider('   ')).toBeNull();
    expect(normalizeProvider(null)).toBeNull();
    expect(normalizeProvider(undefined)).toBeNull();
  });
});
