import type { MatchingPair } from '@/types/screen-content';
import {
  MISTAKE_LIMIT,
  buildRows,
  dealMatching,
  isCorrect,
  isCorrectPair,
} from '../matchingLogic';

const PAIRS: MatchingPair[] = [
  { leftId: 'l1', leftText: 'one', rightId: 'r1', rightText: 'ONE' },
  { leftId: 'l2', leftText: 'two', rightId: 'r2', rightText: 'TWO' },
  { leftId: 'l3', leftText: 'three', rightId: 'r3', rightText: 'THREE' },
  { leftId: 'l4', leftText: 'four', rightId: 'r4', rightText: 'FOUR' },
];

/** Deterministic rng: replays the given numbers, then repeats the last one. */
function seeded(values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe('dealMatching', () => {
  it('keeps every item, with its text, on its own side', () => {
    const { left, right } = dealMatching(PAIRS);

    expect(left.map((item) => item.id).sort()).toEqual(['l1', 'l2', 'l3', 'l4']);
    expect(right.map((item) => item.id).sort()).toEqual(['r1', 'r2', 'r3', 'r4']);
    expect(left.find((item) => item.id === 'l3')?.text).toBe('three');
    expect(right.find((item) => item.id === 'r3')?.text).toBe('THREE');
  });

  it('never deals every pair onto its own row', () => {
    // An rng that always returns 0 leaves both columns in authored order, which
    // is fully aligned; the deal must break that rather than hand it back.
    const { left, right } = dealMatching(PAIRS, seeded([0]));

    const aligned = left.every((item, index) => item.id.slice(1) === right[index].id.slice(1));
    expect(aligned).toBe(false);
  });

  it('shuffles both columns, not just one', () => {
    // Over many deals with a real rng, both columns must be seen out of authored
    // order at least once.
    let leftMoved = false;
    let rightMoved = false;
    for (let round = 0; round < 40; round++) {
      const { left, right } = dealMatching(PAIRS);
      if (left.map((item) => item.id).join() !== 'l1,l2,l3,l4') leftMoved = true;
      if (right.map((item) => item.id).join() !== 'r1,r2,r3,r4') rightMoved = true;
    }
    expect(leftMoved).toBe(true);
    expect(rightMoved).toBe(true);
  });

  it('accepts the single-pair case, where alignment is unavoidable', () => {
    const { left, right } = dealMatching([PAIRS[0]]);
    expect(left).toEqual([{ id: 'l1', text: 'one' }]);
    expect(right).toEqual([{ id: 'r1', text: 'ONE' }]);
  });
});

describe('buildRows', () => {
  const left = [
    { id: 'l1', text: 'one' },
    { id: 'l2', text: 'two' },
    { id: 'l3', text: 'three' },
  ];
  const right = [
    { id: 'r2', text: 'TWO' },
    { id: 'r3', text: 'THREE' },
    { id: 'r1', text: 'ONE' },
  ];

  it('pairs the columns positionally while nothing is solved', () => {
    expect(buildRows(left, right, [])).toEqual([
      { leftId: 'l1', rightId: 'r2', solved: false },
      { leftId: 'l2', rightId: 'r3', solved: false },
      { leftId: 'l3', rightId: 'r1', solved: false },
    ]);
  });

  it('sinks a solved pair to the bottom and compacts the rest', () => {
    expect(buildRows(left, right, [['l2', 'r2']])).toEqual([
      { leftId: 'l1', rightId: 'r3', solved: false },
      { leftId: 'l3', rightId: 'r1', solved: false },
      { leftId: 'l2', rightId: 'r2', solved: true },
    ]);
  });

  it('keeps solved rows in solve order', () => {
    expect(
      buildRows(left, right, [
        ['l3', 'r3'],
        ['l1', 'r1'],
      ])
    ).toEqual([
      { leftId: 'l2', rightId: 'r2', solved: false },
      { leftId: 'l3', rightId: 'r3', solved: true },
      { leftId: 'l1', rightId: 'r1', solved: true },
    ]);
  });

  it('always fills both cells of every row', () => {
    const rows = buildRows(left, right, [['l1', 'r1']]);
    expect(rows.length).toBe(3);
    expect(rows.every((row) => row.leftId !== '' && row.rightId !== '')).toBe(true);
  });
});

describe('isCorrectPair', () => {
  it('is true only for an authored pair', () => {
    expect(isCorrectPair(PAIRS, 'l2', 'r2')).toBe(true);
    expect(isCorrectPair(PAIRS, 'l2', 'r3')).toBe(false);
    expect(isCorrectPair(PAIRS, 'nope', 'r2')).toBe(false);
  });
});

describe('isCorrect', () => {
  it('forgives the first mistake and nothing after it', () => {
    expect(MISTAKE_LIMIT).toBe(2);
    expect(isCorrect(0)).toBe(true);
    expect(isCorrect(1)).toBe(true);
    expect(isCorrect(2)).toBe(false);
    expect(isCorrect(7)).toBe(false);
  });
});
