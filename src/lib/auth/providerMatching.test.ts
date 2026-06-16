import { normalizeProvider, isMeaningfulProvider, isProviderLinkedToUser } from './providerMatching';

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

describe('isMeaningfulProvider', () => {
  it('treats "unknown" and null as not meaningful', () => {
    expect(isMeaningfulProvider('unknown')).toBe(false);
    expect(isMeaningfulProvider(null)).toBe(false);
  });
  it('treats real providers as meaningful', () => {
    expect(isMeaningfulProvider('google')).toBe(true);
    expect(isMeaningfulProvider('email')).toBe(true);
  });
});

describe('isProviderLinkedToUser', () => {
  const linked = [{ provider: 'email' }, { provider: 'google' }];

  it('returns true when signing in with a linked provider (regression: email+google account using google)', () => {
    expect(isProviderLinkedToUser('google', linked)).toBe(true);
    expect(isProviderLinkedToUser('email', linked)).toBe(true);
  });

  it('returns false when the provider is NOT among the linked identities', () => {
    expect(isProviderLinkedToUser('apple', linked)).toBe(false);
  });

  it('is case-insensitive on identity provider values', () => {
    expect(isProviderLinkedToUser('google', [{ provider: 'GOOGLE' }])).toBe(true);
  });

  it('returns false for empty/missing identities or provider', () => {
    expect(isProviderLinkedToUser('google', [])).toBe(false);
    expect(isProviderLinkedToUser('google', null)).toBe(false);
    expect(isProviderLinkedToUser('google', undefined)).toBe(false);
    expect(isProviderLinkedToUser(null, linked)).toBe(false);
  });
});
