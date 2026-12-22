import { questDots, type QuestDot } from '@/lib/utils/questDots';

const kinds = (dots: QuestDot[]) => dots.map((d) => d.kind);

describe('questDots', () => {
  it('in progress: filled + outline up to target', () => {
    expect(kinds(questDots({ progress: 8, target: 10 }))).toEqual([
      ...Array(8).fill('filled'),
      'outline',
      'outline',
    ]);
  });
  it('small countable renders all individually', () => {
    expect(kinds(questDots({ progress: 1, target: 3 }))).toEqual(['filled', 'outline', 'outline']);
  });
  it('exactly complete: target filled + one next ring', () => {
    expect(kinds(questDots({ progress: 10, target: 10 }))).toEqual([
      ...Array(10).fill('filled'),
      'next',
    ]);
  });
  it('keep going: extra reps filled + one next ring', () => {
    expect(kinds(questDots({ progress: 16, target: 10 }))).toEqual([
      ...Array(16).fill('filled'),
      'next',
    ]);
  });
  it('maxed at 18: no next ring', () => {
    expect(kinds(questDots({ progress: 18, target: 10 }))).toEqual(Array(18).fill('filled'));
  });
  it('one-time not done', () => {
    expect(kinds(questDots({ progress: 0, target: 1 }))).toEqual(['outline']);
  });
  it('one-time done: filled + next', () => {
    expect(kinds(questDots({ progress: 1, target: 1 }))).toEqual(['filled', 'next']);
  });
});
