export type QuestDotKind = 'filled' | 'outline' | 'next';
export interface QuestDot {
  kind: QuestDotKind;
}

const MAX_DOTS = 18;

/**
 * Pure dot model for a quest's current cycle (design §6).
 *
 * - `filled` = min(progress, 18)
 * - while not yet at target: append `target - progress` `outline` (to-go) dots
 * - once complete but below the 18 cap: append one pale `next` ring (keep-going)
 * - at the 18 cap: no `next` ring
 */
export function questDots({
  progress,
  target,
}: {
  progress: number;
  target: number;
}): QuestDot[] {
  const filled = Math.min(Math.max(progress, 0), MAX_DOTS);
  const dots: QuestDot[] = Array.from({ length: filled }, () => ({ kind: 'filled' as const }));

  if (progress < target) {
    const todo = Math.min(target, MAX_DOTS) - filled;
    for (let i = 0; i < todo; i++) dots.push({ kind: 'outline' });
  } else if (progress < MAX_DOTS) {
    dots.push({ kind: 'next' });
  }
  return dots;
}

export const QUEST_DOT_CAP = MAX_DOTS;
