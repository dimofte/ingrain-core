import type { MatchingPair } from '@/types/screen-content';

/**
 * Wrong matches the screen forgives. The second one costs the screen — and says
 * so immediately, by reddening the current progress pill.
 */
export const MISTAKE_LIMIT = 2;

/** One tappable card: an id and the text it shows. */
export interface MatchingItem {
  id: string;
  text: string;
}

/** A solved pair, in the order it was solved. */
export type SolvedPair = readonly [leftId: string, rightId: string];

/**
 * One row of the grid. Unsolved rows hold whichever cards currently sit at the
 * same height in the two columns — the pairing carries no meaning there. Solved
 * rows hold a real pair.
 */
export interface MatchingRow {
  leftId: string;
  rightId: string;
  solved: boolean;
}

/** Fisher-Yates, on a copy, with an injectable rng so tests can pin the deal. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** True when every row of the deal would already be a correct pair. */
function fullyAligned(
  pairs: MatchingPair[],
  left: MatchingItem[],
  right: MatchingItem[]
): boolean {
  return left.every((item, index) => isCorrectPair(pairs, item.id, right[index].id));
}

/**
 * Deal both columns, shuffled independently.
 *
 * A deal where every pair happens to land on its own row reads as a solved
 * screen, so it is re-dealt. With one pair that is unavoidable — and harmless —
 * so it is allowed through. The attempt cap keeps a hostile rng (or a
 * single-outcome one in tests) from spinning: after it, the right column is
 * rotated by one, which breaks alignment for any pair count above 1.
 */
export function dealMatching(
  pairs: MatchingPair[],
  random: () => number = Math.random
): { left: MatchingItem[]; right: MatchingItem[] } {
  const leftItems = pairs.map((pair) => ({ id: pair.leftId, text: pair.leftText }));
  const rightItems = pairs.map((pair) => ({ id: pair.rightId, text: pair.rightText }));

  if (pairs.length < 2) {
    return { left: leftItems, right: rightItems };
  }

  const MAX_ATTEMPTS = 20;
  let left = shuffled(leftItems, random);
  let right = shuffled(rightItems, random);

  for (let attempt = 0; attempt < MAX_ATTEMPTS && fullyAligned(pairs, left, right); attempt++) {
    left = shuffled(leftItems, random);
    right = shuffled(rightItems, random);
  }

  if (fullyAligned(pairs, left, right)) {
    right = [...right.slice(1), right[0]];
  }

  return { left, right };
}

/**
 * The grid, top to bottom: unsolved rows first (the two columns compacted and
 * paired positionally), then the solved pairs in the order they were solved.
 */
export function buildRows(
  left: MatchingItem[],
  right: MatchingItem[],
  solved: readonly SolvedPair[]
): MatchingRow[] {
  const solvedLeft = new Set(solved.map(([leftId]) => leftId));
  const solvedRight = new Set(solved.map(([, rightId]) => rightId));

  const openLeft = left.filter((item) => !solvedLeft.has(item.id));
  const openRight = right.filter((item) => !solvedRight.has(item.id));

  const rows: MatchingRow[] = openLeft.map((item, index) => ({
    leftId: item.id,
    rightId: openRight[index].id,
    solved: false,
  }));

  solved.forEach(([leftId, rightId]) => rows.push({ leftId, rightId, solved: true }));
  return rows;
}

/** Whether these two cards are an authored pair. */
export function isCorrectPair(pairs: MatchingPair[], leftId: string, rightId: string): boolean {
  return pairs.some((pair) => pair.leftId === leftId && pair.rightId === rightId);
}

/** The screen's verdict, from the number of wrong matches submitted. */
export function isCorrect(mistakes: number): boolean {
  return mistakes < MISTAKE_LIMIT;
}
