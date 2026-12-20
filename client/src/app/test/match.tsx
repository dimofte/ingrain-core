import { useState } from 'react';
import { Text, YStack } from 'tamagui';
import { MatchingScreen } from '@/components/domain/lesson/screens';
import type { MatchingPair } from '@/types/screen-content';

/**
 * 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY 🚨
 * Listed in `docs/core/project-context.md` → "REMOVE BEFORE THE FIRST PRODUCTION
 * DEPLOY", together with the rest of the `/test` namespace.
 *
 * Hidden manual-test route for the matching exercise (`/test/match`), in the
 * spirit of `/email-login`: no navigation entry point, reachable by URL. Four
 * pairs whose card text runs from one word to fourteen, on both sides of the
 * gutter, so row heights, wrapping, and the right-aligned left column can all be
 * judged by eye. Also the fixture for `e2e/tests/lesson-matching.spec.ts`.
 *
 * Ids pair by number: l1↔r1 … l4↔r4.
 */
const PAIRS: MatchingPair[] = [
  {
    leftId: 'l1',
    leftText: 'Stonewalling',
    rightId: 'r1',
    rightText: 'Your partner is left guessing what you feel, and guesses worse than the truth',
  },
  {
    leftId: 'l2',
    leftText: 'Saying what you need out loud before you explain why you need it',
    rightId: 'r2',
    rightText: 'Trust',
  },
  {
    leftId: 'l3',
    leftText: 'Keeping score',
    rightId: 'r3',
    rightText: 'Every disagreement now arrives carrying the whole history',
  },
  {
    leftId: 'l4',
    leftText: 'Asking one more question before you answer',
    rightId: 'r4',
    rightText: 'Curiosity',
  },
];

export default function MatchTestScreen() {
  // Remounting re-deals the grid so the screen can be replayed.
  const [round, setRound] = useState(0);
  const [lastResult, setLastResult] = useState<string | null>(null);

  return (
    <YStack flex={1} backgroundColor="$background">
      <MatchingScreen
        key={round}
        question="Match each behavior with its impact:"
        pairs={PAIRS}
        totalScreens={1}
        currentScreen={0}
        onComplete={(isCorrect) => {
          setLastResult(isCorrect ? 'correct' : 'incorrect');
          setRound((r) => r + 1);
        }}
      />
      {lastResult && (
        <Text
          fontFamily="$body"
          fontSize={13}
          color="$textTertiary"
          textAlign="center"
          paddingBottom="$3"
          data-testid="match-last-result">
          {lastResult}
        </Text>
      )}
    </YStack>
  );
}
