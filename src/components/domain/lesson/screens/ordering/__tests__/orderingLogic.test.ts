import type { OrderingPhrase } from '@/types/screen-content';
import { evaluateOrdering, shuffleOrdering } from '../orderingLogic';

const PHRASES: OrderingPhrase[] = [
  { id: 'p1', text: 'one', correctOrder: 1 },
  { id: 'p2', text: 'two', correctOrder: 2, feedback: 'two needs one first.' },
  { id: 'p3', text: 'three', correctOrder: 3, feedback: 'three needs two first.' },
  { id: 'p4', text: 'four', correctOrder: 4, feedback: 'four needs three first.' },
  { id: 'p5', text: 'five', correctOrder: 5, feedback: 'five needs four first.' },
];

const CORRECT = ['p1', 'p2', 'p3', 'p4', 'p5'];

describe('shuffleOrdering', () => {
  it('keeps every phrase exactly once', () => {
    const ids = shuffleOrdering(PHRASES);
    expect([...ids].sort()).toEqual([...CORRECT].sort());
  });

  it('never returns the correct order', () => {
    for (let i = 0; i < 200; i++) {
      expect(shuffleOrdering(PHRASES)).not.toEqual(CORRECT);
    }
  });

  it('returns a two-item list reversed (the only other permutation)', () => {
    expect(shuffleOrdering(PHRASES.slice(0, 2))).toEqual(['p2', 'p1']);
  });
});

describe('evaluateOrdering', () => {
  it('reports the correct order as correct with no notes', () => {
    const result = evaluateOrdering(PHRASES, CORRECT);
    expect(result.isCorrect).toBe(true);
    expect(result.notes).toEqual([]);
    expect(result.marks).toEqual({
      p1: 'right',
      p2: 'right',
      p3: 'right',
      p4: 'right',
      p5: 'right',
    });
  });

  it('marks in-slot cards right, flipped seams wrong, and the rest neutral', () => {
    // p1/p2 are in their slots; p4 flipped its seam with p3; p3 and p5 are out of
    // place but flipped nothing of their own, so there is nothing to say to them.
    const result = evaluateOrdering(PHRASES, ['p1', 'p2', 'p4', 'p5', 'p3']);
    expect(result.isCorrect).toBe(false);
    expect(result.marks).toEqual({
      p1: 'right',
      p2: 'right',
      p3: 'neutral',
      p4: 'wrong',
      p5: 'neutral',
    });
  });

  it('marks a flipped phrase even when it carries no authored piece', () => {
    const sparse: OrderingPhrase[] = [
      { id: 'a', text: 'a', correctOrder: 1 },
      { id: 'b', text: 'b', correctOrder: 2 },
      { id: 'c', text: 'c', correctOrder: 3, feedback: 'c needs b.' },
    ];
    const result = evaluateOrdering(sparse, ['b', 'a', 'c']);
    expect(result.marks).toEqual({ a: 'neutral', b: 'wrong', c: 'right' });
    expect(result.notes).toEqual([]);
  });

  it('fires notes on relative order only — 1,2,4,5,3 fires exactly one', () => {
    const result = evaluateOrdering(PHRASES, ['p1', 'p2', 'p4', 'p5', 'p3']);
    expect(result.notes).toEqual(['four needs three first.']);
  });

  it('lists several notes in the order their cards appear on screen', () => {
    // Fully reversed: every seam flips, and the notes read top-to-bottom against
    // the stack (p5 first, p2 last) rather than by correctOrder.
    const result = evaluateOrdering(PHRASES, ['p5', 'p4', 'p3', 'p2', 'p1']);
    expect(result.notes).toEqual([
      'five needs four first.',
      'four needs three first.',
      'three needs two first.',
      'two needs one first.',
    ]);
  });

  it('skips phrases with no authored piece', () => {
    const sparse: OrderingPhrase[] = [
      { id: 'a', text: 'a', correctOrder: 1 },
      { id: 'b', text: 'b', correctOrder: 2 },
      { id: 'c', text: 'c', correctOrder: 3, feedback: 'c needs b.' },
    ];
    const result = evaluateOrdering(sparse, ['c', 'b', 'a']);
    expect(result.isCorrect).toBe(false);
    expect(result.notes).toEqual(['c needs b.']);
  });
});
