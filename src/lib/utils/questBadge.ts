/** Count of unlocked quest ids the user has not seen yet. Pure — drives the unlock badge. */
export function newQuestCount(unlockedIds: string[], seen: Set<string>): number {
  return unlockedIds.reduce((n, id) => (seen.has(id) ? n : n + 1), 0);
}
