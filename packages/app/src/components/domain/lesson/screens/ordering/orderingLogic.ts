import type { OrderingPhrase } from '@/types/screen-content';

/**
 * How a phrase resolved:
 * - `right` — in its correct slot.
 * - `wrong` — placed before its predecessor, so its error piece fired.
 * - `neutral` — out of place, but no seam of its own flipped. Nothing to say
 *   about it, so it is neither praised nor blamed.
 */
export type OrderingMark = 'right' | 'wrong' | 'neutral';

export interface OrderingEvaluation {
  /** Every phrase sits in its correct slot. */
  isCorrect: boolean;
  /** Phrase id → how it resolved. */
  marks: Record<string, OrderingMark>;
  /**
   * Authored error pieces that fired, in the order their cards appear on
   * screen, so the notes read top-to-bottom against the stack. Shorter than the
   * number of `wrong` marks when a flipped phrase carries no authored piece.
   */
  notes: string[];
}

function byCorrectOrder(phrases: OrderingPhrase[]): OrderingPhrase[] {
  return [...phrases].sort((a, b) => a.correctOrder - b.correctOrder);
}

function fisherYates(ids: string[]): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Shuffled phrase ids for the initial stack. Never returns the correct order:
 * every item is on screen from the start, so a correct shuffle would hand the
 * learner the answer for free.
 */
export function shuffleOrdering(phrases: OrderingPhrase[]): string[] {
  const correct = byCorrectOrder(phrases).map((p) => p.id);
  if (correct.length < 2) return correct;

  let shuffled = fisherYates(correct);
  while (shuffled.every((id, index) => id === correct[index])) {
    shuffled = fisherYates(correct);
  }
  return shuffled;
}

/**
 * Grade an arrangement. See `../content/instructions/quiz/ordering.md` for the
 * authoring side of the feedback model.
 */
export function evaluateOrdering(
  phrases: OrderingPhrase[],
  orderIds: string[]
): OrderingEvaluation {
  const positionOf = new Map(orderIds.map((id, index) => [id, index]));

  const isCorrect = phrases.every(
    (phrase) => positionOf.get(phrase.id) === phrase.correctOrder - 1
  );

  // In its slot until a flipped seam says otherwise; out of place without one is
  // neutral, since there is no note to explain it.
  const marks: Record<string, OrderingMark> = {};
  for (const phrase of phrases) {
    marks[phrase.id] = positionOf.get(phrase.id) === phrase.correctOrder - 1 ? 'right' : 'neutral';
  }

  const fired: { at: number; feedback?: string }[] = [];
  if (!isCorrect) {
    const sequence = byCorrectOrder(phrases);
    for (let i = 1; i < sequence.length; i++) {
      const phrase = sequence[i];
      const predecessor = sequence[i - 1];

      const at = positionOf.get(phrase.id);
      const predecessorAt = positionOf.get(predecessor.id);
      if (at === undefined || predecessorAt === undefined) continue;
      if (at >= predecessorAt) continue;

      // A flipped seam outranks the slot check: the card carries a note, so it
      // needs the ✗ that note points at.
      marks[phrase.id] = 'wrong';
      fired.push({ at, feedback: phrase.feedback });
    }
  }

  const notes = fired
    .sort((a, b) => a.at - b.at)
    .map((entry) => entry.feedback)
    .filter((feedback): feedback is string => Boolean(feedback));

  return { isCorrect, marks, notes };
}
