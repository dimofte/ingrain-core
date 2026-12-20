import { newQuestCount } from '@/lib/utils/questBadge';

describe('newQuestCount', () => {
  it('counts unlocked quests not in the seen set', () => {
    expect(newQuestCount(['a', 'b', 'c'], new Set(['a']))).toBe(2);
  });
  it('is zero when all seen', () => {
    expect(newQuestCount(['a', 'b'], new Set(['a', 'b']))).toBe(0);
  });
  it('ignores seen ids no longer unlocked', () => {
    expect(newQuestCount(['a'], new Set(['a', 'x']))).toBe(0);
  });
  it('is zero with no unlocked quests', () => {
    expect(newQuestCount([], new Set(['a']))).toBe(0);
  });
});
